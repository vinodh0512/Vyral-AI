import argparse
import requests
import json
import sys
from urllib.parse import quote_plus
from json import dumps
import phonenumbers
from phonenumbers.phonenumberutil import region_code_for_country_code, region_code_for_number
import pycountry

# HARDCODED SESSION ID FROM USER
DEFAULT_SESSION_ID = "74105344789%3A1xLRdLYRYnSKHr%3A25%3AAYgqzUkFllmOJBbd3Ly1j7tArN0wUNszDdytyti9OQ"

def getUserId(username, sessionsId):
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "x-ig-app-id": "936619743392459",
        "referer": "https://www.instagram.com/"
    }
    try:
        api = requests.get(
            f'https://i.instagram.com/api/v1/users/web_profile_info/?username={username}',
            headers=headers,
            cookies={'sessionid': sessionsId},
            timeout=10
        )
        api.raise_for_status() # Raise error for 404/500
        data = api.json()
        if "data" in data and data["data"]["user"]:
            return {"id": data["data"]['user']['id'], "error": None}
        return {"id": None, "error": "User not found or empty data"}
    except Exception as e:
        sys.stderr.write(f"Error getting ID: {str(e)}\n")
        return {"id": None, "error": f"Failed to get ID: {str(e)}"}

def getInfo(search, sessionId, searchType="username"):
    if searchType == "username":
        data = getUserId(search, sessionId)
        if data["error"]: return data
        userId = data["id"]
    else:
        userId = str(search)

    try:
        response = requests.get(
            f'https://i.instagram.com/api/v1/users/{userId}/info/',
            headers={'User-Agent': 'Instagram 64.0.0.14.96'},
            cookies={'sessionid': sessionId},
            timeout=10
        )
        response.raise_for_status()
        info_user = response.json().get("user")
        if not info_user: return {"user": None, "error": "User info is null"}
        info_user["userID"] = userId
        return {"user": info_user, "error": None}
    except Exception as e:
        sys.stderr.write(f"Error getting Info: {str(e)}\n")
        return {"user": None, "error": f"Failed to get Info: {str(e)}"}

def get_post_data(userId, sessionId):
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "x-ig-app-id": "936619743392459"
    }
    url = f'https://i.instagram.com/api/v1/feed/user/{userId}/'
    try:
        res = requests.get(url, headers=headers, cookies={'sessionid': sessionId}, timeout=10)
        return res.json().get("items", [])
    except Exception as e:
        sys.stderr.write(f"Error getting posts: {str(e)}\n")
        return []

def advanced_lookup(username):
    data = "signed_body=SIGNATURE." + quote_plus(dumps({"q": username, "skip_recovery": "1"}, separators=(",", ":")))
    try:
        api = requests.post(
            'https://i.instagram.com/api/v1/users/lookup/',
            headers={"User-Agent": "Instagram 101.0.0.15.120", "X-IG-App-ID": "124024574287414"},
            data=data
        )
        return {"user": api.json(), "error": None}
    except: return {"user": None, "error": "rate limit"}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('-s', '--sessionid', default=DEFAULT_SESSION_ID)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('-u', '--username')
    group.add_argument('-i', '--id')
    args = parser.parse_args()

    result = getInfo(args.username or args.id, args.sessionid, "id" if args.id else "username")
    
    if result.get("error"):
        print(json.dumps({"error": result["error"]}))
        return

    infos = result["user"]

    # Build structured JSON output for Node.js
    output = {
        "username": infos.get("username"),
        "userID": infos.get("userID"),
        "full_name": infos.get("full_name"),
        "is_verified": infos.get("is_verified"),
        "is_business": infos.get("is_business"),
        "is_private": infos.get("is_private"),
        "follower_count": infos.get("follower_count"),
        "following_count": infos.get("following_count"),
        "media_count": infos.get("media_count"),
        "biography": infos.get("biography"),
        "external_url": infos.get("external_url"),
        "reels_count": infos.get("total_reels_videos") or infos.get("total_igtv_videos") or 0,
        "profile_pic_url": infos.get("hd_profile_pic_url_info", {}).get("url") or infos.get("profile_pic_url"),
        "posts": []
    }

    # Format Phone Number
    if infos.get("public_phone_number"):
        phonenr = "+" + str(infos.get("public_phone_country_code")) + " " + str(infos.get("public_phone_number"))
        try:
            pn = phonenumbers.parse(phonenr)
            countrycode = region_code_for_number(pn)
            country = pycountry.countries.get(alpha_2=countrycode)
            output["public_phone_formatted"] = f"{phonenr} ({country.name})"
        except: 
            output["public_phone_formatted"] = phonenr

    # Posts
    posts = get_post_data(infos["userID"], args.sessionid)
    if posts:
        for p in posts:
            m_type = p.get("media_type")
            type_str = "Photo" if m_type == 1 else "Video" if m_type == 2 else "Album"
            output["posts"].append({
                "type": type_str,
                "likes": p.get("like_count", 0),
                "views": p.get("play_count") or p.get("view_count") or 0,
                "link": f"https://instagr.am/p/{p.get('code')}"
            })

    # Output JSON string for backend to parse
    print(json.dumps(output))

if __name__ == "__main__":
    main()