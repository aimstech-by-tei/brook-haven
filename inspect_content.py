import urllib.request
import ssl
from bs4 import BeautifulSoup

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

pages = [
    '/community-services',
    '/board-directory',
    '/hoa-management-company',
    '/mailing-list-subscription'
]

for p in pages:
    url = f'https://www.brook-haven.org{p}'
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, context=ctx, timeout=10) as res:
            soup = BeautifulSoup(res.read().decode('utf-8', errors='ignore'), 'html.parser')
            print(f"=== {p} ===")
            # Extract text blocks
            for tag in soup.find_all(['h1', 'h2', 'h3', 'p', 'li']):
                txt = tag.get_text(strip=True)
                if txt and len(txt) > 5 and not txt.startswith('Home') and not txt.startswith('Resource Center'):
                    print(f"  {tag.name}: {txt[:100]}")
    except Exception as e:
        print(f"Err {p}: {e}")

