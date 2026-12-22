"""Transforme la liste Excel des partenaires en api/seed/partners.php (données privées, jamais versionnées).
Usage : python3 tools/partners.py liste.xlsx
Les descriptions ne reprennent que des faits concordants trouvés dans des sources publiques ; sans certitude, le texte reste neutre."""
import json, pathlib, re, sys, openpyxl
OUT = pathlib.Path(__file__).resolve().parents[1] / 'public/api/seed/partners.php'
FACTS = {
 'Dar Lala moune': dict(name='Dar Lala Moune', type='guesthouse', address='21 Derb El Guebbas, Douh, Fès el-Bali', d=('Douh, Fès el-Bali','Douh, Fes el-Bali'), am=['wifi','restaurant','transfer'], fr='Maison d’hôtes à taille humaine dans le quartier du Douh, au cœur de la médina de Fès. Restaurant sur place et navette aéroport sur demande.', en='A small-scale guesthouse in the Douh quarter, in the heart of the Fes medina. On-site restaurant and airport shuttle on request.'),
 'Riad El Ghalia': dict(address='13 Derb Ras Rhi, Ras Jnan, Fès', d=('R’cif, Fès el-Bali','R’cif, Fes el-Bali'), am=['ac','terrace','restaurant'], fr='Riad de la médina de Fès, près de la place R’cif et de la medersa Seffarine : chambres autour d’un patio central et terrasse sur les toits.', en='A riad in the Fes medina near R’cif square and the Seffarine madrasa, with rooms around a central patio and a rooftop terrace.'),
 'Riad Oasis de fes': dict(name='Riad Oasis de Fès'),
 'House Idrissi Fes Medina': dict(type='guesthouse'),
 'Palais Sheherazade': dict(address='23 Arsat Bennis, Douh, Fès el-Bali', d=('Douh, Fès el-Bali','Douh, Fes el-Bali'), am=['pool','spa','hammam','terrace','restaurant','transfer'], fr='Palais du XIXe siècle dans la médina de Fès : jardin, piscine, spa et cuisine marocaine, à quelques minutes à pied de Bab Boujloud.', en='A 19th-century palace in the Fes medina with a garden, pool, spa and Moroccan cuisine, a few minutes’ walk from Bab Boujloud.'),
 'palais Chahd Luxury': dict(name='Palais Chahd Luxury', d=('R’cif, Fès el-Bali','R’cif, Fes el-Bali'), am=['wifi','ac','pool','terrace','restaurant','transfer'], fr='Riad-palais de Fès el-Bali avec piscine intérieure et terrasse sur les toits, à moins de dix minutes à pied de la place R’cif.', en='A palace-riad in Fes el-Bali with an indoor pool and rooftop terrace, less than ten minutes’ walk from R’cif square.'),
 'Palais Shazam': dict(address='41 Derb Bel Mouaz, Talaa Kebira, Fès el-Bali', d=('Talaa Kebira, Fès el-Bali','Talaa Kebira, Fes el-Bali'), am=['wifi','pool','spa','hammam','terrace','restaurant','transfer'], fr='Riad avec spa, hammam, piscine extérieure et jardin sur la Talaa Kebira, à quelques minutes à pied de la medersa Bou Inania et de Bab Boujloud.', en='A riad with spa, hammam, outdoor pool and garden on Talaa Kebira, a few minutes’ walk from the Bou Inania madrasa and Bab Boujloud.'),
 'Riad Ruh Fes': dict(address='Talaa Sghira, Fès', d=('Talaa Sghira, Fès el-Bali','Talaa Sghira, Fes el-Bali'), am=['wifi','ac','breakfast','terrace','restaurant'], fr='Riad intimiste de la médina de Fès, près de Bab Boujloud : petit-déjeuner local, restaurant et terrasse sur les toits.', en='An intimate riad in the Fes medina near Bab Boujloud, with local breakfast, a restaurant and a rooftop terrace.'),
 'Riad Chahd Palace': dict(d=('R’cif, Fès el-Bali','R’cif, Fes el-Bali'), am=['hammam'], fr='Riad de Fès el-Bali avec hammam et espace détente, à moins de dix minutes à pied de la place R’cif et de la place Seffarine.', en='A riad in Fes el-Bali with a hammam and relaxation area, less than ten minutes’ walk from R’cif and Seffarine squares.'),
 'Riad Dar El Mathaf': dict(address='31 Derb Serraj, Talaa Sghira, Fès el-Bali', d=('Talaa Sghira, Fès el-Bali','Talaa Sghira, Fes el-Bali'), am=['wifi','ac','breakfast','terrace','restaurant','transfer'], fr='Riad de sept chambres à une centaine de mètres de la medersa Bou Inania, avec terrasse sur les toits et petit-déjeuner local.', en='A seven-room riad about a hundred metres from the Bou Inania madrasa, with a rooftop terrace and local breakfast.'),
 'Riad Dar Sbah': dict(name='Riad Dar S’bah'),
 'Riad Dar Omar': dict(d=('Bab Boujloud, Fès el-Bali','Bab Boujloud, Fes el-Bali'), am=['wifi','ac','terrace','transfer'], fr='Riad dans une rue calme de la médina de Fès, à environ 200 mètres de Bab Boujloud, avec terrasse commune et service de transfert.', en='A riad on a quiet street in the Fes medina, about 200 metres from Bab Boujloud, with a shared terrace and transfer service.'),
 'Riad Dar Sira': dict(d=('Bab Boujloud, Fès el-Bali','Bab Boujloud, Fes el-Bali'), am=['wifi','ac','breakfast','terrace','transfer'], fr='Riad de Fès el-Bali à quelques minutes à pied de la medersa Bou Inania et de Bab Boujloud. Petit-déjeuner, terrasse et transfert aéroport sur demande.', en='A riad in Fes el-Bali, a few minutes’ walk from the Bou Inania madrasa and Bab Boujloud. Breakfast, terrace and airport transfer on request.'),
 'Riad Dar Timrad': dict(address='32 Derb Serraj, Fès', d=('Médina, Fès el-Bali','Medina, Fes el-Bali'), am=['wifi','ac','pool','spa','hammam','breakfast','restaurant'], fr='Riad de la médina de Fès avec bassins intérieurs, spa et restaurant. Petit-déjeuner servi sur place.', en='A riad in the Fes medina with indoor pools, a spa and a restaurant. Breakfast served on site.'),
}
rows = []
ws = openpyxl.load_workbook(sys.argv[1]).worksheets[0]
for r in ws.iter_rows(min_row=2, values_only=True):
    if not r[1]: continue
    n = r[1].strip(); f = FACTS.get(n, {})
    mail = re.search(r'[^\s@]+@[^\s@]+\.\w+', r[2]).group(0).lower()
    g = str(r[4] or '').strip()
    x = dict(company=f.get('name', n), email=mail, phone='+212 ' + str(r[3]), type=f.get('type', 'riad'), city='fes', google=g if g.startswith('https://') else '', listing=True,
             district=dict(zip(('fr','en'), f.get('d', ('Médina de Fès','Fes medina')))), address=f.get('address', ''), amenities=f.get('am', []))
    if 'fr' in f: x['desc'] = dict(fr=f['fr'], en=f['en'])
    rows.append(x)
OUT.write_text('<?php exit; ?>\n' + json.dumps(rows, ensure_ascii=False, indent=1))
print(len(rows), 'partenaires')
