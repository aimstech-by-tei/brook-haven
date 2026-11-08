import urllib.request
import ssl
from bs4 import BeautifulSoup
from urllib.parse import urljoin

base_url = 'https://www.brook-haven.org'
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

pages = [
    '/',
    '/resource-center',
    '/meeting-minutes',
    '/floor-plans',
    '/community-services',
    '/board-directory',
    '/hoa-management-company',
    '/calendar'
]

for p in pages:
    url = urljoin(base_url, p)
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=10) as res:
            soup = BeautifulSoup(res.read().decode('utf-8', errors='ignore'), 'html.parser')
            print(f"\n==========================================")
            print(f"PAGE: {p}")
            print(f"Title: {soup.title.string if soup.title else 'N/A'}")
            
            # Let's inspect main content text summary
            main = soup.find('main') or soup.find('article') or soup.find('body')
            
            # Find all links in the content area
            links = soup.find_all('a', href=True)
            print(f"Total links on page: {len(links)}")
            for a in links:
                href = a['href']
                text = a.get_text(strip=True)
                if not href.startswith('#') and text:
                    print(f"  [Link] '{text}' => {href}")
            
            for iframe in soup.find_all('iframe'):
                print(f"  [Iframe] {iframe.get('src')}")
                
            for img in soup.find_all('img'):
                print(f"  [Img] alt='{img.get('alt')}' src='{img.get('src')}'")

    except Exception as e:
        print(f"Error fetching {url}: {e}")

