#!/usr/bin/env python3
"""wxapkg_safe.py — safe parsing / decryption / extraction of WeChat mini-program packages (zero dependencies first).

Design goals:
- V1MMWX decryption (PBKDF2-HMAC-SHA1 + AES-256-CBC + XOR);
- strict index validation and path sanitization, rejecting ../, absolute paths, drive letters, UNC, NUL and over-long names;
- compatible with indexLen with / without the fileCount, absolute / relative offsets and an overlapping data area;
- the package content is only read, no code inside the package is executed.

Usage:
  python3 wxapkg_safe.py info    --in <pkg>
  python3 wxapkg_safe.py decrypt --in <pkg> --appid wx... --out <plain>
  python3 wxapkg_safe.py extract --in <pkg> --out <dir> [--max-files N] [--max-total BYTES]

Output: one line of JSON on stdout; on error ok=false + code.
"""
import argparse
import hashlib
import json
import os
import re
import struct
import subprocess
import sys

MAGIC_ENC = b"V1MMWX"
MAC_TAG = b"WAPkgEncryptedTagForMac"
SALT = b"saltiest"
IV = b"the iv: 16 bytes"
DEFAULT_XOR = 0x66

MAX_FILES = 100000
MAX_SINGLE = 128 * 1024 * 1024
MAX_TOTAL = 1024 * 1024 * 1024
MAX_NAME = 1024

WINDOWS_RESERVED = {
    "CON", "PRN", "AUX", "NUL",
    *{f"COM{i}" for i in range(1, 10)},
    *{f"LPT{i}" for i in range(1, 10)},
}


class PkgError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code
        self.message = message


def u32(data, off):
    return struct.unpack_from(">I", data, off)[0]


def ensure(cond, code, message):
    if not cond:
        raise PkgError(code, message)


def derive_key(appid):
    return hashlib.pbkdf2_hmac("sha1", appid.encode("utf-8"), SALT, 1000, 32)


def aes_cbc_decrypt(key, data):
    """AES-256-CBC decryption, without padding handling. Prefers cryptography, falls back to the openssl CLI."""
    try:
        from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
        dec = Cipher(algorithms.AES(key), modes.CBC(IV)).decryptor()
        return dec.update(data) + dec.finalize()
    except ImportError:
        try:
            p = subprocess.run(
                ["openssl", "enc", "-aes-256-cbc", "-d", "-nopad",
                 "-K", key.hex(), "-iv", IV.hex()],
                input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
        except FileNotFoundError:
            raise PkgError("no_aes", "neither cryptography nor openssl is available, cannot decrypt")
        if p.returncode != 0:
            raise PkgError("aes_failed", "openssl decryption failed: %s" % p.stderr.decode("utf-8", "replace")[:200])
        return p.stdout


def decrypt_v1mmwx(data, appid):
    ensure(len(appid) >= 2, "bad_appid", "the AppID needs at least 2 characters")
    ensure(len(data) >= 6 + 1024, "truncated", "the V1MMWX data is shorter than 1030 bytes")
    key = derive_key(appid)
    head = aes_cbc_decrypt(key, data[6:6 + 1024])[:1023]
    xor_key = ord(appid[-2])
    tail = bytes(b ^ xor_key for b in data[6 + 1024:])
    plain = head + tail
    ensure(plain[0] == 0xBE and plain[13] == 0xED, "bad_plain", "the decrypted result lacks the 0xBE/0xED markers (the AppID may be wrong)")
    return plain


def detect(data):
    if data[:6] == MAGIC_ENC:
        return "v1mmwx"
    if len(data) >= 16 and data[:1] == b"\xbe" and data[13:14] == b"\xed":
        return "plain"
    if data.endswith(MAC_TAG):
        return "mac_legacy"
    return "unknown"


def sanitize_name(name):
    """Returns a safe relative path; raises unsafe_name when it is not safe."""
    ensure(isinstance(name, str) and name != "", "unsafe_name", "empty file name")
    ensure("\x00" not in name, "unsafe_name", "the file name contains a NUL")
    n = name.replace("\\", "/")
    ensure(not n.startswith("//"), "unsafe_name", "UNC path: %r" % name)
    ensure(not re.match(r"^[A-Za-z]:", n), "unsafe_name", "drive letter path: %r" % name)
    n = n.lstrip("/")
    ensure(n != "", "unsafe_name", "empty file name")
    parts = []
    for seg in n.split("/"):
        if seg in ("", "."):
            continue
        ensure(seg != "..", "unsafe_name", "the path contains ..: %r" % name)
        ensure(len(seg.encode("utf-8")) <= 255, "unsafe_name", "a path segment is too long: %r" % name)
        ensure(not any(ord(ch) < 32 for ch in seg), "unsafe_name", "the path contains control characters: %r" % name)
        parts.append(seg)
    ensure(parts, "unsafe_name", "empty file name")
    base = parts[-1].split(".")[0].upper()
    ensure(base not in WINDOWS_RESERVED, "unsafe_name", "reserved Windows name: %r" % name)
    rel = "/".join(parts)
    ensure(len(rel.encode("utf-8")) <= MAX_NAME, "unsafe_name", "the file name is too long: %r" % name)
    return rel


def parse_wxapkg(data):
    ensure(len(data) >= 18, "truncated", "the data is shorter than 18 bytes")
    ensure(data[0] == 0xBE and data[13] == 0xED, "bad_magic", "the 0xBE/0xED markers are missing")
    index_len = u32(data, 5)
    body_len = u32(data, 9)
    size = len(data)
    ok_len = size in (14 + index_len + body_len, 18 + index_len + body_len)
    ensure(ok_len, "bad_length",
           "the lengths are not consistent: size=%d index=%d body=%d" % (size, index_len, body_len))
    file_count = u32(data, 14)
    ensure(0 < file_count <= MAX_FILES, "bad_index", "abnormal file count: %d" % file_count)

    pos = 18
    entries = []
    for _ in range(file_count):
        ensure(pos + 4 <= size, "bad_index", "the index is truncated (nameLen)")
        nlen = u32(data, pos)
        pos += 4
        ensure(0 < nlen <= MAX_NAME and pos + nlen <= size, "bad_index", "abnormal file name length: %d" % nlen)
        raw_name = data[pos:pos + nlen]
        pos += nlen
        try:
            name = raw_name.decode("utf-8")
        except UnicodeDecodeError:
            raise PkgError("bad_index", "the file name is not valid UTF-8")
        name = sanitize_name(name)
        ensure(pos + 8 <= size, "bad_index", "the index is truncated (offset/size)")
        off = u32(data, pos)
        sz = u32(data, pos + 4)
        pos += 8
        ensure(sz <= MAX_SINGLE, "too_large", "a single file is too large: %s (%d)" % (name, sz))
        entries.append({"name": name, "offset": off, "size": sz})

    candidates = []
    if pos == 14 + index_len:
        candidates.append(14 + index_len)
    if pos == 18 + index_len:
        candidates.append(18 + index_len)
    ensure(candidates, "bad_index_end",
           "abnormal end position of the index: pos=%d indexLen=%d" % (pos, index_len))
    data_start = candidates[0]

    # offset base: absolute (from the file header) or relative (from the start of the data area).
    mode = "absolute"
    if entries:
        first = entries[0]["offset"]
        if first not in candidates:
            if first + data_start <= size:
                mode = "relative"
            else:
                raise PkgError("bad_offset", "the offset of the first file is out of bounds: %d" % first)
    for e in entries:
        base = 0 if mode == "absolute" else data_start
        abs_off = base + e["offset"]
        ensure(abs_off >= 0 and abs_off + e["size"] <= size, "bad_offset",
               "the file is out of bounds: %s off=%d size=%d" % (e["name"], abs_off, e["size"]))
        e["abs_offset"] = abs_off

    return {
        "index_len": index_len,
        "body_len": body_len,
        "file_count": file_count,
        "offset_mode": mode,
        "data_start": data_start,
        "entries": entries,
    }


def cmd_info(args):
    data = open(args.input, "rb").read()
    kind = detect(data)
    info = {"ok": True, "kind": kind, "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    if kind == "plain":
        parsed = parse_wxapkg(data)
        info.update({
            "file_count": parsed["file_count"],
            "index_len": parsed["index_len"],
            "body_len": parsed["body_len"],
            "offset_mode": parsed["offset_mode"],
            "entries": [{"name": e["name"], "size": e["size"]} for e in parsed["entries"][:50]],
        })
    elif kind == "mac_legacy":
        info["note"] = "macOS <3.8 legacy encrypted package, the key has to be extracted with Frida and the package decrypted separately"
    return info


def cmd_decrypt(args):
    data = open(args.input, "rb").read()
    kind = detect(data)
    if kind == "plain":
        plain = data
    elif kind == "v1mmwx":
        ensure(args.appid, "bad_appid", "the V1MMWX decryption needs --appid (the mini-program AppID, not the wxid)")
        plain = decrypt_v1mmwx(data, args.appid)
    elif kind == "mac_legacy":
        raise PkgError("mac_legacy", "macOS <3.8 legacy encrypted package, the key has to be extracted with Frida")
    else:
        raise PkgError("unknown_format", "unrecognized package format (neither plaintext nor V1MMWX)")
    out = args.out or (os.path.splitext(args.input)[0] + ".plain.wxapkg")
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, "wb") as f:
        f.write(plain)
    return {"ok": True, "kind": kind, "out": out, "size": len(plain),
            "sha256": hashlib.sha256(plain).hexdigest()}


def cmd_extract(args):
    data = open(args.input, "rb").read()
    kind = detect(data)
    if kind == "v1mmwx":
        ensure(args.appid, "bad_appid", "the V1MMWX extraction needs --appid")
        data = decrypt_v1mmwx(data, args.appid)
        kind = "plain"
    elif kind == "mac_legacy":
        raise PkgError("mac_legacy", "macOS <3.8 legacy encrypted package, the key has to be extracted with Frida")
    elif kind != "plain":
        raise PkgError("unknown_format", "unrecognized package format")
    parsed = parse_wxapkg(data)

    max_files = args.max_files or MAX_FILES
    max_total = args.max_total or MAX_TOTAL
    ensure(len(parsed["entries"]) <= max_files, "too_many", "the file count exceeds the limit: %d" % len(parsed["entries"]))
    total = sum(e["size"] for e in parsed["entries"])
    ensure(total <= max_total, "too_large", "the total extracted size exceeds the limit: %d" % total)

    out_root = os.path.abspath(args.out)
    os.makedirs(out_root, exist_ok=True)
    written = 0
    for e in parsed["entries"]:
        dst = os.path.abspath(os.path.join(out_root, e["name"]))
        if os.path.commonpath([out_root, dst]) != out_root:
            raise PkgError("unsafe_name", "the path is out of bounds: %s" % e["name"])
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, "wb") as f:
            f.write(data[e["abs_offset"]:e["abs_offset"] + e["size"]])
        written += 1
    return {"ok": True, "kind": kind, "out": out_root, "files": written,
            "total_bytes": total, "offset_mode": parsed["offset_mode"],
            "sha256": hashlib.sha256(data).hexdigest()}


def main():
    ap = argparse.ArgumentParser(description="safe parsing / decryption / extraction of WeChat mini-program packages")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("info")
    p.add_argument("--in", dest="input", required=True)

    p = sub.add_parser("decrypt")
    p.add_argument("--in", dest="input", required=True)
    p.add_argument("--appid", default="")
    p.add_argument("--out", default="")

    p = sub.add_parser("extract")
    p.add_argument("--in", dest="input", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--appid", default="")
    p.add_argument("--max-files", type=int, default=0)
    p.add_argument("--max-total", type=int, default=0)

    args = ap.parse_args()
    try:
        if args.cmd == "info":
            result = cmd_info(args)
        elif args.cmd == "decrypt":
            result = cmd_decrypt(args)
        else:
            result = cmd_extract(args)
    except PkgError as e:
        print(json.dumps({"ok": False, "code": e.code, "error": e.message}, ensure_ascii=False))
        sys.exit(2)
    except Exception as e:  # noqa: BLE001 - uniform structured errors
        print(json.dumps({"ok": False, "code": "internal", "error": str(e)}, ensure_ascii=False))
        sys.exit(2)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
