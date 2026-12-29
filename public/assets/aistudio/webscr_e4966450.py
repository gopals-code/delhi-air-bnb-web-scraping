import requests
from bs4 import BeautifulSoup
import pandas as pd
import json

BASE_URL = "https://www.airbnb.co.in/s/New-Delhi--India/homes"
HEADERS = {"User-Agent": "Mozilla/5.0"}


def get_results(url):
    response = requests.get(url, headers=HEADERS, timeout=30)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "lxml")

    state_script = soup.find("script", attrs={"data-deferred-state-0": True})
    if state_script is None:
        raise RuntimeError("Airbnb listing data was not found in the response")

    state = json.loads(state_script.string)
    return state["niobeClientData"][0][1]["data"]["presentation"]["staysSearch"]["results"]


name_list = []
price_list = []
reviews_list = []
desc_list = []

results = get_results(BASE_URL)
page_cursors = results["paginationInfo"]["pageCursors"]

for cursor in page_cursors:
    page_results = get_results(
        BASE_URL if cursor == page_cursors[0]
        else requests.Request("GET", BASE_URL, params={"cursor": cursor}).prepare().url
    )

    for listing in page_results["searchResults"]:
        name_list.append(listing.get("title", ""))
        price_list.append(
            listing.get("structuredDisplayPrice", {})
            .get("primaryLine", {})
            .get("price", "")
        )
        reviews_list.append(listing.get("avgRatingLocalized", ""))
        desc_list.append(listing.get("subtitle", ""))

df = pd.DataFrame(
    {
        "Name": name_list,
        "Prices": price_list,
        "Stars and reviews": reviews_list,
        "Description": desc_list,
    }
)
print(df)
df.to_csv("airbnb_delhi.csv", index=False)