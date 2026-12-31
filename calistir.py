"""İlanDenetle'yi başlatır. Python'un kendi kütüphanesi yeter, kurulacak paket yoktur.

    python calistir.py              bu bilgisayarda aç
    python calistir.py --telefon    aynı Wi-Fi'daki telefondan da aç
"""
from __future__ import annotations

import argparse
import http.client
import socket
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

UYGULAMA = Path(__file__).resolve().parent / "uygulama"
# Kayıtlar tarayıcıda adrese bağlı durur. Bu yüzden hep aynı port denenir, sayfa da kökte değil kendi yolunda durur:
# aynı porttan açılan başka bir projenin sayfasıyla karışmaz.
YOL = "/ilandenetle/"
ASIL_PORT = 8017
PORTLAR = [8017, 8018, 8019, *range(8000, 8017)]

TURLER = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
    ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
}


def dosya_bul(yol: str) -> Path | None:
    """İstenen adresin dosyası. uygulama klasörünün dışına çıkan hiçbir yol kabul edilmez."""
    if not yol.startswith(YOL):
        return None
    ad = unquote(yol[len(YOL):]) or "index.html"
    if any(p in ("", ".", "..") for p in ad.split("/")) or set(ad) & set('\\:\0*?"<>|'):
        return None
    d = (UYGULAMA / ad).resolve()
    return d if d.is_relative_to(UYGULAMA) and d.is_file() and d.suffix in TURLER else None


class Istek(BaseHTTPRequestHandler):
    server_version, sys_version = "IlanDenetle", ""
    protocol_version = "HTTP/1.1"
    timeout = 30

    def do_GET(self) -> None:
        yol = urlsplit(self.path).path
        if yol in ("/", YOL.rstrip("/")):
            return self.yaz(302, b"", {"Location": YOL})
        d = dosya_bul(yol)
        if d is None:
            return self.yaz(404, "Böyle bir sayfa yok.".encode(), {"Content-Type": TURLER[".txt"]})
        return self.yaz(200, d.read_bytes(), {"Content-Type": TURLER[d.suffix]})

    do_HEAD = do_GET

    def yaz(self, kod: int, govde: bytes, basliklar: dict[str, str]) -> None:
        self.send_response(kod)
        for k, v in {**basliklar, "Content-Length": str(len(govde)), "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff",
                     "Referrer-Policy": "no-referrer", "X-Uygulama": "IlanDenetle", "X-Kip": self.server.kip}.items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(govde)

    def log_message(self, *_: object) -> None:
        pass


class Sunucu(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, soket: socket.socket, kip: str) -> None:
        super().__init__(soket.getsockname(), Istek, bind_and_activate=False)
        self.socket.close()
        self.socket, self.kip = soket, kip
        self.server_activate()

    def handle_error(self, request: object, client_address: object) -> None:
        if not isinstance(sys.exc_info()[1], OSError):        # tarayıcının bağlantıyı yarıda kesmesi hata değildir
            super().handle_error(request, client_address)


def acik_kopya(port: int) -> str | None:
    """Bu portta İlanDenetle zaten çalışıyorsa kipini ('yerel' ya da 'ag') döndürür."""
    b = http.client.HTTPConnection("127.0.0.1", port, timeout=1)
    try:
        b.request("HEAD", YOL)
        y = b.getresponse()
        return y.getheader("X-Kip") if y.getheader("X-Uygulama") == "IlanDenetle" else None
    except (OSError, http.client.HTTPException):
        return None
    finally:
        b.close()


def port_bos_mu(port: int) -> bool:
    """Port hem bu bilgisayar hem ev ağı için boş mu?

    Windows'ta biri 127.0.0.1'i, öbürü bütün ağı dinleyen iki program aynı porta hatasız yerleşebilir ve tarayıcı yanlış
    programı açar. Porta tek başına sahip olmayı istemek (EXCLUSIVEADDRUSE) bunu yakalar.
    """
    with socket.socket() as s:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            s.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        try:
            s.bind(("0.0.0.0", port))
        except OSError:
            return False
    return True


def port_ayir(portlar: list[int], adres: str) -> socket.socket:
    for port in portlar:
        if port_bos_mu(port):
            s = socket.socket()
            try:
                s.bind((adres, port))
                return s
            except OSError:
                s.close()
    sys.exit("  8000-8019 arasında boş port bulunamadı. Açık kalan pencereleri kapatıp tekrar dene.")


def yerel_ip() -> str:
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))           # veri göndermez, yalnızca hangi ağ kartının kullanıldığını öğrenir
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


def ag_ortak_mi() -> bool:
    """Windows bu ağı "Ortak" mı sayıyor? Öyleyse telefondan gelen bağlantı engellenir. Yalnızca okur, ayar değiştirmez."""
    if sys.platform != "win32":
        return False
    komut = "(Get-NetConnectionProfile | Where-Object IPv4Connectivity -eq Internet | Select-Object -First 1).NetworkCategory"
    try:
        s = subprocess.run(["powershell", "-NoProfile", "-Command", komut], capture_output=True, text=True, timeout=15)
    except (OSError, subprocess.TimeoutExpired):
        return False
    return s.stdout.strip() == "Public"


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    p = argparse.ArgumentParser(description="İlanDenetle: ikinci el ilanını denetler, temizini yazar")
    p.add_argument("--telefon", action="store_true", help="aynı Wi-Fi'daki cihazlara aç")
    p.add_argument("--port", type=int, help=f"varsayılan {ASIL_PORT}")
    p.add_argument("--tarayici-acma", action="store_true")
    a = p.parse_args()
    portlar = [a.port] if a.port else PORTLAR

    def tarayici(adres: str) -> None:
        if not a.tarayici_acma:
            threading.Thread(target=webbrowser.open, args=(adres,), daemon=True).start()

    kip = acik_kopya(portlar[0])
    if kip == "yerel" and a.telefon:
        sys.exit("\n  İlanDenetle zaten açık, ama yalnızca bu bilgisayara. O pencereyi kapat, sonra bunu tekrar aç.")
    if kip:
        adres = f"http://127.0.0.1:{portlar[0]}{YOL}"
        print(f"\n  İlanDenetle zaten açık:  {adres}")
        if a.telefon:
            print(f"  Telefondan aç:           http://{yerel_ip()}:{portlar[0]}{YOL}")
        if not a.tarayici_acma:
            webbrowser.open(adres)
        return

    soket = port_ayir(portlar, "0.0.0.0" if a.telefon else "127.0.0.1")
    port = soket.getsockname()[1]
    sunucu = Sunucu(soket, "ag" if a.telefon else "yerel")
    adres = f"http://127.0.0.1:{port}{YOL}"
    print(f"\n  İlanDenetle çalışıyor:  {adres}")
    if a.telefon:
        print(f"  Telefondan aç:          http://{yerel_ip()}:{port}{YOL}   (aynı Wi-Fi'da olmalı)")
        print("  İlanların açtığın cihazda kalır, telefonda yazdığın bilgisayarda görünmez.")
        if ag_ortak_mi():
            print("\n  Windows bu ağı 'Ortak ağ' sayıyor, telefondan gelen bağlantıyı engelleyebilir.")
            print("  Kendi ev ağınsa: Ayarlar > Ağ ve İnternet > ağının özellikleri > 'Özel ağ' seç.")
    if not a.port and port != ASIL_PORT:
        print(f"\n  {ASIL_PORT} portunu başka bir program kullanıyor, bu sefer {port} açıldı.")
        print(f"  Kayıtlı ilanların {ASIL_PORT} adresinde duruyor. Onları görmek için öbür programı kapatıp bunu yeniden aç.")
    print("\n  Kapatmak için bu pencereyi kapat ya da Ctrl+C'ye bas.\n")
    tarayici(adres)                               # soket dinlemeye başladı, tarayıcı hemen bağlanabilir

    try:
        sunucu.serve_forever()
    except KeyboardInterrupt:                     # Ctrl+C ile kapatıldı, hata değil
        pass
    finally:
        sunucu.server_close()


if __name__ == "__main__":
    main()
