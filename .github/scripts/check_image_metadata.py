#!/usr/bin/env python3
"""Fail if any image under assets/images/ contains EXIF, XMP, IPTC, COM, or PNG text metadata."""

import glob
import struct
import sys


def check_webp(path: str, data: bytes) -> list[str]:
    findings = []
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        return [f"{path}: invalid WebP header"]
    pos = 12
    while pos + 8 <= len(data):
        fourcc = data[pos:pos + 4]
        size = struct.unpack("<I", data[pos + 4:pos + 8])[0]
        if fourcc in (b"EXIF", b"XMP "):
            findings.append(f"{path}: contains WebP {fourcc.decode('latin1').strip()} chunk")
        pos += 8 + size + (size % 2)
    return findings


def check_jpeg(path: str, data: bytes) -> list[str]:
    findings = []
    pos = 2
    while pos + 4 <= len(data):
        if data[pos] != 0xFF:
            break
        marker = data[pos + 1]
        if marker == 0xDA:  # Start of Scan
            break
        seg_len = struct.unpack(">H", data[pos + 2:pos + 4])[0]
        if marker == 0xE1:
            findings.append(f"{path}: contains JPEG APP1 (EXIF/XMP) segment")
        elif marker == 0xED:
            findings.append(f"{path}: contains JPEG APP13 (IPTC/Photoshop) segment")
        elif marker == 0xFE:
            findings.append(f"{path}: contains JPEG COM segment")
        pos += 2 + seg_len
    return findings


def check_png(path: str, data: bytes) -> list[str]:
    findings = []
    pos = 8
    while pos + 8 <= len(data):
        length = struct.unpack(">I", data[pos:pos + 4])[0]
        ctype = data[pos + 4:pos + 8]
        if ctype in (b"tEXt", b"iTXt", b"zTXt", b"eXIf"):
            findings.append(f"{path}: contains PNG {ctype.decode('latin1')} chunk")
        pos += 12 + length
    return findings


def main() -> int:
    findings = []
    count = 0
    for path in sorted(glob.glob("assets/images/**/*", recursive=True)):
        lower = path.lower()
        if not lower.endswith((".webp", ".jpg", ".jpeg", ".png")):
            continue
        count += 1
        with open(path, "rb") as f:
            data = f.read()
        if lower.endswith(".webp"):
            findings.extend(check_webp(path, data))
        elif lower.endswith((".jpg", ".jpeg")):
            findings.extend(check_jpeg(path, data))
        elif lower.endswith(".png"):
            findings.extend(check_png(path, data))

    if findings:
        print(f"Metadata check FAILED across {count} images ({len(findings)} finding(s)):")
        for item in findings:
            print(f"  - {item}")
        return 1

    print(f"Metadata check passed: 0 findings across {count} images.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
