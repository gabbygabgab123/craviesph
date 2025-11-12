import pandas as pd
import json
import os
from collections import defaultdict

print("📘 Reading PSGC Excel file...")
file_path = "PSGC-3Q-2025-Publication-Datafile.xlsx"
sheet_name = "PSGC"

df = pd.read_excel(file_path, sheet_name=sheet_name, dtype=str)
df.columns = [c.strip() for c in df.columns]

print("🧩 Columns detected:", df.columns.tolist())

def norm(text):
    if not isinstance(text, str):
        return ""
    return " ".join(text.strip().split())

df["Geographic Level"] = df["Geographic Level"].apply(norm)
df["Name"] = df["Name"].apply(norm)

print("📊 Unique Geographic Levels:")
print(df["Geographic Level"].dropna().unique().tolist())

places = defaultdict(lambda: defaultdict(list))
current_province = None
current_city = None

print("🔧 Building hierarchy using short codes...")

for _, row in df.iterrows():
    level = norm(row["Geographic Level"])
    name = norm(row["Name"])

    if level == "Prov":
        current_province = name
        current_city = None
    elif level in ["City", "Mun", "SubMun"]:
        current_city = name
    elif level == "Bgy":
        if current_province and current_city:
            places[current_province][current_city].append(name)

final_data = {}
for prov, cities in places.items():
    final_data[prov] = {}
    for city, barangays in cities.items():
        final_data[prov][city] = sorted(list(set(barangays)))

os.makedirs("static/data", exist_ok=True)
with open("static/data/ph_places.json", "w", encoding="utf-8") as f:
    json.dump(final_data, f, ensure_ascii=False, indent=2)

print("🎉 Done! File saved at static/data/ph_places.json")
print(f"📦 Provinces: {len(final_data)}")
