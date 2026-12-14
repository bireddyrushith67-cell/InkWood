//! Inkwood local server.
//!
//! A tiny, dependency-free HTTP server that serves the Inkwood web app and
//! persists your library to disk. It listens on loopback only, seeds a sample
//! world on first launch, and shuts down cleanly when asked from the UI.

use std::collections::HashMap;
use std::env;
use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Component, Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const VERSION: &str = "1.0.0";
const NAME: &str = "inkwood";
const DEFAULT_PORT: u16 = 7878;
const PORT_TRIES: u16 = 20;
const MAX_BODY: usize = 200 * 1024 * 1024;
const MAX_HEAD: usize = 64 * 1024;

#[derive(Clone)]
struct Config {
    port: u16,
    explicit_port: bool,
    no_browser: bool,
    resources: PathBuf,
    data_dir: PathBuf,
}

struct State {
    cfg: Config,
    lock: Mutex<()>,
}

#[derive(Debug)]
struct Request {
    method: String,
    target: String,
    headers: HashMap<String, String>,
    body: Vec<u8>,
}

fn main() {
    let cfg = parse_args();
    let state = Arc::new(State {
        cfg: cfg.clone(),
        lock: Mutex::new(()),
    });

    if let Err(e) = ensure_data(&cfg) {
        eprintln!("Inkwood: could not prepare library folder: {e}");
        std::process::exit(1);
    }
    if !cfg.resources.join("web/index.html").exists() {
        eprintln!(
            "Inkwood: app resources not found at {}",
            cfg.resources.display()
        );
        std::process::exit(1);
    }

    // Reuse an already-running Inkwood if possible.
    if !cfg.explicit_port {
        for port in DEFAULT_PORT..DEFAULT_PORT + PORT_TRIES {
            if probe_instance(port) {
                let url = format!("http://127.0.0.1:{port}/");
                println!("Inkwood is already running at {url}");
                if !cfg.no_browser {
                    open_browser(&url);
                }
                return;
            }
        }
    }

    let listener = match bind_listener(&cfg) {
        Ok(l) => l,
        Err(e) => {
            eprintln!("Inkwood: could not start a local server: {e}");
            std::process::exit(1);
        }
    };
    let port = listener.local_addr().map(|a| a.port()).unwrap_or(cfg.port);
    let url = format!("http://127.0.0.1:{port}/");

    println!("Inkwood {VERSION}");
    println!("  open     {url}");
    println!("  library  {}", cfg.data_dir.display());

    if !cfg.no_browser {
        let url = url.clone();
        thread::spawn(move || {
            thread::sleep(Duration::from_millis(350));
            open_browser(&url);
        });
    }

    for stream in listener.incoming() {
        match stream {
            Ok(stream) => {
                let state = Arc::clone(&state);
                thread::spawn(move || {
                    let _ = handle(stream, state);
                });
            }
            Err(_) => {}
        }
    }
}

fn parse_args() -> Config {
    let mut port = DEFAULT_PORT;
    let mut explicit_port = false;
    let mut no_browser = false;
    let mut resources: Option<PathBuf> = None;
    let mut data_dir: Option<PathBuf> = None;

    let mut args = env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--port" | "-p" => {
                if let Some(v) = args.next() {
                    if let Ok(p) = v.parse::<u16>() {
                        port = p;
                        explicit_port = true;
                    }
                }
            }
            "--no-browser" => no_browser = true,
            "--resources" => resources = args.next().map(PathBuf::from),
            "--data-dir" => data_dir = args.next().map(PathBuf::from),
            "--version" | "-V" => {
                println!("Inkwood {VERSION}");
                std::process::exit(0);
            }
            "--help" | "-h" => {
                println!(
                    "Inkwood {VERSION}\n\nUSAGE:\n    inkwood-server [OPTIONS]\n\n\
                     OPTIONS:\n    -p, --port <PORT>        Port to listen on (default: 7878)\n\
                     \x20       --no-browser         Do not open a browser window\n\
                     \x20       --resources <DIR>    App resources directory\n\
                     \x20       --data-dir <DIR>     Library data directory\n\
                     \x20   -h, --help               Show this help\n"
                );
                std::process::exit(0);
            }
            _ => {}
        }
    }

    let resources = resources
        .or_else(|| env::var_os("INKWOOD_RESOURCES").map(PathBuf::from))
        .unwrap_or_else(default_resources);
    let data_dir = data_dir
        .or_else(|| env::var_os("INKWOOD_DATA_DIR").map(PathBuf::from))
        .unwrap_or_else(default_data_dir);

    Config {
        port,
        explicit_port,
        no_browser,
        resources,
        data_dir,
    }
}

fn default_resources() -> PathBuf {
    if let Ok(exe) = env::current_exe() {
        // AppImage layout: <AppDir>/usr/bin/inkwood-server -> <AppDir>/usr/share/inkwood
        if let Some(bin) = exe.parent() {
            if let Some(usr) = bin.parent() {
                if let Some(appdir) = usr.parent() {
                    let p = appdir.join("usr/share/inkwood");
                    if p.join("web/index.html").exists() {
                        return p;
                    }
                }
            }
            // Dev layout: target/server -> resources
            let p = bin.join("resources");
            if p.join("web/index.html").exists() {
                return p;
            }
        }
    }
    env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("resources")
}

fn default_data_dir() -> PathBuf {
    if let Some(xdg) = env::var_os("XDG_DATA_HOME") {
        return PathBuf::from(xdg).join(NAME);
    }
    let home = env::var_os("HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("/tmp"));
    home.join(".local/share").join(NAME)
}

fn bind_listener(cfg: &Config) -> std::io::Result<TcpListener> {
    if cfg.explicit_port {
        return TcpListener::bind(("127.0.0.1", cfg.port));
    }
    let mut last_err = None;
    for port in DEFAULT_PORT..DEFAULT_PORT + PORT_TRIES {
        match TcpListener::bind(("127.0.0.1", port)) {
            Ok(l) => return Ok(l),
            Err(e) => last_err = Some(e),
        }
    }
    if let Some(e) = last_err {
        // Last resort: let the OS pick a free port.
        if let Ok(l) = TcpListener::bind(("127.0.0.1", 0)) {
            return Ok(l);
        }
        return Err(e);
    }
    TcpListener::bind(("127.0.0.1", 0))
}

fn probe_instance(port: u16) -> bool {
    let addr = format!("127.0.0.1:{port}");
    let mut stream = match TcpStream::connect_timeout(
        &addr.parse().unwrap(),
        Duration::from_millis(180),
    ) {
        Ok(s) => s,
        Err(_) => return false,
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(400)));
    let req = format!(
        "GET /api/info HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
    );
    if stream.write_all(req.as_bytes()).is_err() {
        return false;
    }
    let mut buf = Vec::new();
    let mut tmp = [0u8; 2048];
    loop {
        match stream.read(&mut tmp) {
            Ok(0) => break,
            Ok(n) => {
                buf.extend_from_slice(&tmp[..n]);
                if buf.len() > 16 * 1024 {
                    break;
                }
            }
            Err(_) => break,
        }
    }
    String::from_utf8_lossy(&buf).contains("\"name\":\"inkwood\"")
}

fn ensure_data(cfg: &Config) -> std::io::Result<()> {
    fs::create_dir_all(cfg.data_dir.join("assets"))?;
    let library = cfg.data_dir.join("library.json");
    if !library.exists() {
        let seed = cfg.resources.join("seed/library.json");
        if seed.exists() {
            fs::copy(seed, &library)?;
        } else {
            fs::write(&library, "{\"version\":1,\"books\":[]}")?;
        }
    }
    // Always restore bundled sample assets if they are missing.
    let seed_assets = cfg.resources.join("seed/assets");
    if seed_assets.is_dir() {
        if let Ok(entries) = fs::read_dir(seed_assets) {
            for entry in entries.flatten() {
                let path = entry.path();
                if path.is_file() {
                    if let Some(name) = path.file_name() {
                        let dest = cfg.data_dir.join("assets").join(name);
                        if !dest.exists() {
                            let _ = fs::copy(&path, &dest);
                        }
                    }
                }
            }
        }
    }
    Ok(())
}

fn handle(mut stream: TcpStream, state: Arc<State>) -> std::io::Result<()> {
    let req = match read_request(&mut stream) {
        Ok(Some(r)) => r,
        Ok(None) => return Ok(()),
        Err(_) => return Ok(()),
    };

    let path = req
        .target
        .split('?')
        .next()
        .unwrap_or("/")
        .to_string();

    if path.starts_with("/api/") {
        handle_api(&mut stream, &state, &req, &path)
    } else {
        serve_static(&mut stream, &state.cfg.resources.join("web"), &path)
    }
}

fn read_request(stream: &mut TcpStream) -> std::io::Result<Option<Request>> {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(15)));
    let mut buf = Vec::new();
    let mut tmp = [0u8; 8192];
    let header_end = loop {
        let n = stream.read(&mut tmp)?;
        if n == 0 {
            break None;
        }
        buf.extend_from_slice(&tmp[..n]);
        if let Some(pos) = find_bytes(&buf, b"\r\n\r\n") {
            break Some(pos);
        }
        if buf.len() > MAX_HEAD {
            return Ok(None);
        }
    };
    let Some(header_end) = header_end else {
        return Ok(None);
    };
    let head = String::from_utf8_lossy(&buf[..header_end]).to_string();
    let mut lines = head.lines();
    let Some(request_line) = lines.next() else {
        return Ok(None);
    };
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("").to_string();
    let target = parts.next().unwrap_or("/").to_string();
    if method.is_empty() || target.is_empty() {
        return Ok(None);
    }
    let mut headers = HashMap::new();
    for line in lines {
        if let Some((k, v)) = line.split_once(':') {
            headers.insert(k.trim().to_ascii_lowercase(), v.trim().to_string());
        }
    }
    let content_len = headers
        .get("content-length")
        .and_then(|v| v.parse::<usize>().ok())
        .unwrap_or(0);
    if content_len > MAX_BODY {
        return Ok(None);
    }
    let mut body = buf[header_end + 4..].to_vec();
    while body.len() < content_len {
        match stream.read(&mut tmp) {
            Ok(0) => break,
            Ok(n) => body.extend_from_slice(&tmp[..n]),
            Err(_) => break,
        }
    }
    body.truncate(content_len);
    Ok(Some(Request {
        method,
        target,
        headers,
        body,
    }))
}

fn handle_api(
    stream: &mut TcpStream,
    state: &Arc<State>,
    req: &Request,
    path: &str,
) -> std::io::Result<()> {
    if req.method == "GET" && path == "/api/info" {
        let body = format!(
            "{{\"name\":\"{}\",\"version\":\"{}\",\"dataDir\":\"{}\"}}",
            NAME,
            VERSION,
            json_escape(&state.cfg.data_dir.to_string_lossy())
        );
        return respond_json(stream, 200, &body);
    }

    if requires_write_origin_guard(req) {
        let origin = req.headers.get("origin").cloned().unwrap_or_default();
        if !origin.is_empty()
            && !origin.starts_with("http://127.0.0.1")
            && !origin.starts_with("http://localhost")
        {
            return respond_json(stream, 403, "{\"error\":\"forbidden origin\"}");
        }
    }

    if path == "/api/library" {
        match req.method.as_str() {
            "GET" => {
                let file = state.cfg.data_dir.join("library.json");
                match fs::read(&file) {
                    Ok(bytes) => respond_bytes(
                        stream,
                        200,
                        "application/json; charset=utf-8",
                        &bytes,
                        "no-store",
                        false,
                    ),
                    Err(_) => respond_json(
                        stream,
                        500,
                        "{\"error\":\"library could not be read\"}",
                    ),
                }
            }
            "PUT" | "POST" => {
                let body = &req.body;
                if body.is_empty() || body.first() != Some(&b'{') {
                    return respond_json(stream, 400, "{\"error\":\"invalid library data\"}");
                }
                let _guard = state.lock.lock().unwrap_or_else(|e| e.into_inner());
                match write_atomic(&state.cfg.data_dir.join("library.json"), body) {
                    Ok(_) => respond_json(
                        stream,
                        200,
                        &format!("{{\"ok\":true,\"bytes\":{}}}", body.len()),
                    ),
                    Err(e) => respond_json(
                        stream,
                        500,
                        &format!("{{\"error\":\"{}\"}}", json_escape(&e.to_string())),
                    ),
                }
            }
            "OPTIONS" => respond_options(stream),
            _ => respond_json(stream, 405, "{\"error\":\"method not allowed\"}"),
        }
    } else if let Some(raw_name) = path.strip_prefix("/api/assets/") {
        let name = percent_decode(raw_name);
        if !safe_asset_name(&name) {
            return respond_json(stream, 400, "{\"error\":\"invalid asset name\"}");
        }
        let file = state.cfg.data_dir.join("assets").join(&name);
        match req.method.as_str() {
            "GET" => match fs::read(&file) {
                Ok(bytes) => respond_bytes(
                    stream,
                    200,
                    mime_for(&file),
                    &bytes,
                    "public, max-age=31536000, immutable",
                    false,
                ),
                Err(_) => respond_json(stream, 404, "{\"error\":\"asset not found\"}"),
            },
            "PUT" | "POST" => {
                if req.body.is_empty() {
                    return respond_json(stream, 400, "{\"error\":\"empty asset\"}");
                }
                let _guard = state.lock.lock().unwrap_or_else(|e| e.into_inner());
                match write_atomic(&file, &req.body) {
                    Ok(_) => respond_json(
                        stream,
                        200,
                        &format!(
                            "{{\"ok\":true,\"url\":\"/api/assets/{}\"}}",
                            json_escape(&name)
                        ),
                    ),
                    Err(e) => respond_json(
                        stream,
                        500,
                        &format!("{{\"error\":\"{}\"}}", json_escape(&e.to_string())),
                    ),
                }
            }
            "DELETE" => {
                let _guard = state.lock.lock().unwrap_or_else(|e| e.into_inner());
                let _ = fs::remove_file(&file);
                respond_json(stream, 200, "{\"ok\":true}")
            }
            "OPTIONS" => respond_options(stream),
            _ => respond_json(stream, 405, "{\"error\":\"method not allowed\"}"),
        }
    } else if path == "/api/shutdown" && req.method == "POST" {
        respond_json(stream, 200, "{\"ok\":true}")?;
        thread::spawn(|| {
            thread::sleep(Duration::from_millis(200));
            std::process::exit(0);
        });
        Ok(())
    } else if req.method == "OPTIONS" {
        respond_options(stream)
    } else {
        respond_json(stream, 404, "{\"error\":\"not found\"}")
    }
}

fn requires_write_origin_guard(req: &Request) -> bool {
    matches!(req.method.as_str(), "PUT" | "POST" | "DELETE")
}

fn serve_static(stream: &mut TcpStream, web_root: &Path, raw_path: &str) -> std::io::Result<()> {
    let decoded = percent_decode(raw_path);
    let rel = decoded.trim_start_matches('/');
    let rel = if rel.is_empty() { "index.html" } else { rel };
    let candidate = web_root.join(rel);

    let root = match web_root.canonicalize() {
        Ok(p) => p,
        Err(_) => {
            return respond_bytes(
                stream,
                500,
                "text/plain; charset=utf-8",
                b"App resources missing",
                "no-store",
                false,
            )
        }
    };
    let resolved = match normalize_path(&candidate).and_then(|p| p.canonicalize().ok()) {
        Some(p) => p,
        None => return not_found(stream),
    };
    if !resolved.starts_with(&root) || !resolved.is_file() {
        return not_found(stream);
    }
    let bytes = match fs::read(&resolved) {
        Ok(b) => b,
        Err(_) => return not_found(stream),
    };
    let cache = if rel.starts_with("fonts/") {
        "public, max-age=31536000, immutable"
    } else {
        "no-cache"
    };
    let mut extra = Vec::new();
    if mime_for(&resolved).starts_with("text/html") {
        extra.push((
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
        ));
    }
    respond_bytes(
        stream,
        200,
        mime_for(&resolved),
        &bytes,
        cache,
        false,
    )
    .map(|_| ())
}

fn normalize_path(path: &Path) -> Option<PathBuf> {
    let mut out = PathBuf::new();
    for comp in path.components() {
        match comp {
            Component::Prefix(_) => out.push(comp.as_os_str()),
            Component::RootDir => out.push(comp.as_os_str()),
            Component::CurDir => {}
            Component::ParentDir => {
                if !out.pop() {
                    return None;
                }
            }
            Component::Normal(part) => out.push(part),
        }
    }
    Some(out)
}

fn not_found(stream: &mut TcpStream) -> std::io::Result<()> {
    respond_bytes(
        stream,
        404,
        "text/plain; charset=utf-8",
        b"Not found",
        "no-store",
        false,
    )
}

fn respond_options(stream: &mut TcpStream) -> std::io::Result<()> {
    let headers = [
        ("Access-Control-Allow-Methods", "GET, PUT, POST, DELETE, OPTIONS"),
        ("Access-Control-Allow-Headers", "Content-Type"),
        ("Access-Control-Max-Age", "86400"),
    ];
    respond(stream, 204, "text/plain", "no-store", &headers, b"")
}

fn respond_json(stream: &mut TcpStream, status: u16, body: &str) -> std::io::Result<()> {
    respond_bytes(
        stream,
        status,
        "application/json; charset=utf-8",
        body.as_bytes(),
        "no-store",
        false,
    )
}

fn respond_bytes(
    stream: &mut TcpStream,
    status: u16,
    content_type: &str,
    body: &[u8],
    cache: &str,
    _head_only: bool,
) -> std::io::Result<()> {
    respond(stream, status, content_type, cache, &[], body)
}

fn respond(
    stream: &mut TcpStream,
    status: u16,
    content_type: &str,
    cache: &str,
    extra: &[(&str, &str)],
    body: &[u8],
) -> std::io::Result<()> {
    let reason = match status {
        200 => "OK",
        204 => "No Content",
        400 => "Bad Request",
        403 => "Forbidden",
        404 => "Not Found",
        405 => "Method Not Allowed",
        413 => "Payload Too Large",
        500 => "Internal Server Error",
        _ => "OK",
    };
    let mut head = format!(
        "HTTP/1.1 {status} {reason}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nConnection: close\r\nCache-Control: {cache}\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\n",
        body.len()
    );
    for (k, v) in extra {
        head.push_str(&format!("{k}: {v}\r\n"));
    }
    head.push_str("\r\n");
    stream.write_all(head.as_bytes())?;
    stream.write_all(body)?;
    stream.flush()
}

fn write_atomic(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let tmp = path.with_file_name(format!(
        ".{}.{}.{}.tmp",
        path.file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| "inkwood".into()),
        std::process::id(),
        nanos
    ));
    {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all().ok();
    }
    fs::rename(&tmp, path)?;
    Ok(())
}

fn safe_asset_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 128
        && !name.starts_with('.')
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_')
}

fn mime_for(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "html" | "htm" => "text/html; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "avif" => "image/avif",
        "ico" => "image/x-icon",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "txt" | "md" => "text/plain; charset=utf-8",
        "map" => "application/json; charset=utf-8",
        _ => "application/octet-stream",
    }
}

fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(hi), Some(lo)) = (hex_val(bytes[i + 1]), hex_val(bytes[i + 2])) {
                out.push((hi << 4) | lo);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).to_string()
}

fn hex_val(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

fn find_bytes(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    haystack
        .windows(needle.len())
        .position(|window| window == needle)
}

fn json_escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len() + 2);
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out
}

fn open_browser(url: &str) {
    let candidates: [(&str, &[&str]); 3] = [
        ("xdg-open", &[url]),
        ("gio", &["open", url]),
        ("sensible-browser", &[url]),
    ];
    for (program, args) in candidates {
        let result = Command::new(program)
            .args(args)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn();
        if result.is_ok() {
            return;
        }
    }
    eprintln!("Inkwood: could not open a browser. Visit {url}");
}
