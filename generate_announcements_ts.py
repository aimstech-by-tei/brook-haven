import json

with open('announcements_data.json', 'r', encoding='utf-8') as f:
    items = json.load(f)

lines = []
lines.append('import { AnnouncementItem } from "@/types";')
lines.append('')
lines.append('export const announcementsData: AnnouncementItem[] = [')

for item in items:
    slug = item.get('slug', '')
    title = item.get('title', '').replace('"', '\\"')
    year = item.get('year', '2020')
    raw_paras = item.get('paragraphs', [])
    clean_paras = [p.replace('"', '\\"').replace('\n', ' ') for p in raw_paras if len(p.strip()) > 15]
    if not clean_paras:
        clean_paras = ["Official notification and communication for Brook Haven Homeowners Association."]
    summary = clean_paras[0][:160] + '...' if len(clean_paras[0]) > 160 else clean_paras[0]
    
    category = "Community"
    lower_title = title.lower()
    if 'meeting' in lower_title or 'minutes' in lower_title:
        category = "Meeting"
    elif 'election' in lower_title or 'director' in lower_title:
        category = "Election"
    elif 'management' in lower_title:
        category = "Management"
    elif 'notice' in lower_title or 'scheduled' in lower_title:
        category = "Notice"
        
    important = "true" if any(k in lower_title for k in ['switching', 'new management', 'annual meeting', 'election']) else "false"
    
    lines.append('  {')
    lines.append(f'    id: "ann-{slug}",')
    lines.append(f'    slug: "{slug}",')
    lines.append(f'    title: "{title}",')
    lines.append(f'    date: "{year}",')
    lines.append(f'    year: "{year}",')
    lines.append(f'    category: "{category}",')
    lines.append(f'    important: {important},')
    lines.append(f'    summary: "{summary}",')
    lines.append(f'    paragraphs: {json.dumps(clean_paras)},')
    lines.append('  },')

lines.append('];')
lines.append('')

with open('src/data/announcements.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))

print("Successfully wrote src/data/announcements.ts")

