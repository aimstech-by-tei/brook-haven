import os
import re
import urllib.request
import ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

out_dir = os.path.join(os.getcwd(), 'downloaded_documents')
os.makedirs(out_dir, exist_ok=True)

docs = [
    # Resource Center
    ("BHHOA Jan 2018 Candidate Form.docx", "https://docs.google.com/document/d/1RjK-XDqxmO8miEbR7m-pAc6kCKr-Zhs1FmzyR_Lda_g/export?format=docx"),
    ("Arch_Standards.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKTEQ3UURubTEzQ1k"),
    ("Architectural_Change_Request.pdf", "https://drive.google.com/uc?export=download&id=15PJlgDM51gf7lWjXYwDENNn03PX96Lg6"),
    ("brookhaven-bylaws.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKZzdHSHpJVk1JOEE"),
    ("brookhaven-covenant.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKZS1Pbk5kU1BkMFE"),
    ("Resolution_2-2010_parking.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKajgyRk41OU8yeVE"),
    ("Resolution_3-2007_Administrative.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKa0RZMGxFX05lTGM"),
    ("Resolution_3-2007_ARC_Violations.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKdXRNX255b1pvRTQ"),
    ("Resolution_3-2007_Assessments.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKM0lHcVFrS3JMelk"),
    ("Resolution_1-2023_Trash.pdf", "https://drive.google.com/uc?export=download&id=15RiKHOHj47krGIT0KoZ1FD3I_udF_mMG"),
    
    # Meeting Minutes
    ("Annual_Meeting_Minutes_2_16_22.docx", "https://drive.google.com/uc?export=download&id=1Na-Up51sbn7QyPzu_Jt7qA0XOgtnFwM5"),
    ("minutes_1_16_2019_annualmeeting.pdf", "https://drive.google.com/uc?export=download&id=1LvgHFe8nZnf5IHA6Ydl2-31ZeHQyDw1q"),
    ("minutes_1_19_2018_annualmeeting.docx", "https://drive.google.com/uc?export=download&id=1YvQaU9vYQDnhGiBwbCvUVEjiDiCKEHbP"),
    ("minutes_july_13_16_special_election_public.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKU3dkdXBNTDlyelk"),
    ("minutes_1_18_2017_annualmeeting.docx", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKZTd1Uy1zUVQwa1k"),
    ("minutes_3_18_2021_annualmeeting.docx", "https://drive.google.com/uc?export=download&id=1F7HFLylSA1Np283g9vg0j1tM97LlcMJt"),
    ("minutes_5_11_2016_public.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKYk1ISzZseFRtZ2c"),
    ("minutes_7_15_2015_public.docx", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKekN3S0RkX1h4SXc"),
    ("notes_6_8_2016_public.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKZE1jSTdmRFYzZ00"),

    # Floor Plans
    ("FultonModel_FloorPlan.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKQVFJdHFES1l6dUE"),
    ("PinewoodModel_FloorPlan.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKQTNLTl9SLUstZ0E"),
    ("PrincetonModel_FloorPlan.pdf", "https://drive.google.com/uc?export=download&id=0B5CFp9gn8eBKRnIwczZiQ0lKeWc"),

    # Board Directory
    ("Board_Directory.csv", "https://docs.google.com/spreadsheets/d/1O_0s8Ep60TErTXWKVrO5aim5mmP0z4tw3IWczSS1Pho/export?format=csv")
]

for filename, url in docs:
    filepath = os.path.join(out_dir, filename)
    print(f"Downloading {filename}...")
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, context=ctx, timeout=20) as res:
            data = res.read()
            with open(filepath, 'wb') as f:
                f.write(data)
            print(f"  -> SUCCESS ({len(data)} bytes)")
    except Exception as e:
        print(f"  -> FAILED: {e}")

print("\nDownload finished.")

