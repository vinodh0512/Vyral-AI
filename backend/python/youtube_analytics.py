import requests
import json
import argparse
import sys

API_KEY = "AIzaSyDEe2lyIL_VRkjwtw8_42LypIUcJ86exFo"

def get_channel_id_from_handle(handle):
    """
    Resolves a handle (e.g., @MrBeast) to a Channel ID using the Search API.
    """
    url = f"https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q={handle}&key={API_KEY}"
    try:
        response = requests.get(url)
        data = response.json()
        
        if "items" in data and len(data["items"]) > 0:
            return data["items"][0]["snippet"]["channelId"]
    except Exception as e:
        # print(f"Error resolving handle: {e}", file=sys.stderr)
        pass
    return None

def get_stats_via_api(channel_identifier):
    # Determine if it's a Handle or ID
    channel_id = channel_identifier
    
    # Simple heuristic: If it starts with @, it's a handle. 
    # If it's 24 chars starting with UC, it's likely an ID.
    if channel_identifier.startswith('@') or len(channel_identifier) < 20: 
        resolved_id = get_channel_id_from_handle(channel_identifier)
        if resolved_id:
            channel_id = resolved_id
        else:
             return {"error": f"Could not resolve handle '{channel_identifier}' to a Channel ID."}

    # API Call for Channel Stats
    url = f"https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet,contentDetails&id={channel_id}&key={API_KEY}"
    
    try:
        response = requests.get(url)
        data = response.json()

        if "items" in data and len(data["items"]) > 0:
            item = data["items"][0]
            snippet = item["snippet"]
            stats = item["statistics"]
            content_details = item["contentDetails"]
            
            # Construct Profile URL (prioritize custom URL handle)
            custom_url = snippet.get("customUrl")
            if custom_url:
                profile_link = f"https://www.youtube.com/{custom_url}"
            else:
                profile_link = f"https://www.youtube.com/channel/{channel_id}"

            # --- Fetch Recent Videos ---
            recent_videos = []
            try:
                uploads_playlist_id = content_details["relatedPlaylists"]["uploads"]
                
                # 1. Get list of video IDs from Uploads playlist
                pl_url = f"https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId={uploads_playlist_id}&maxResults=12&key={API_KEY}"
                pl_resp = requests.get(pl_url)
                pl_data = pl_resp.json()
                
                video_ids = []
                if "items" in pl_data:
                    for vid_item in pl_data["items"]:
                        video_ids.append(vid_item["contentDetails"]["videoId"])
                
                if video_ids:
                    # 2. Get stats for these videos
                    ids_str = ",".join(video_ids)
                    v_url = f"https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet&id={ids_str}&key={API_KEY}"
                    v_resp = requests.get(v_url)
                    v_data = v_resp.json()
                    
                    if "items" in v_data:
                        for v in v_data["items"]:
                            recent_videos.append({
                                "title": v["snippet"]["title"],
                                "videoId": v["id"],
                                "views": int(v["statistics"].get("viewCount", 0)),
                                "likes": int(v["statistics"].get("likeCount", 0)),
                                "comments": int(v["statistics"].get("commentCount", 0)),
                                "publishedAt": v["snippet"]["publishedAt"],
                                "thumbnail": v["snippet"]["thumbnails"].get("medium", v["snippet"]["thumbnails"]["default"])["url"]
                            })
            except Exception as e:
                # print(f"Error fetching videos: {e}", file=sys.stderr)
                pass # Fail silently on videos if robust stats needed for channel only

            # Construct the summary format expected by your frontend
            summary = {
                "channel_info": {
                    "name": snippet["title"],
                    "profile_url": profile_link,
                    "subscribers": int(stats.get("subscriberCount", 0)),
                    "video_count": int(stats.get("videoCount", 0)),
                    "view_count": int(stats.get("viewCount", 0)),
                    "description": snippet.get("description", ""),
                    "thumbnail": snippet["thumbnails"].get("high", snippet["thumbnails"]["default"])["url"]
                },
                "overall_stats": {
                    "subscribers": int(stats.get("subscriberCount", 0)),
                    "total_videos_count": int(stats.get("videoCount", 0)),
                    "total_views": int(stats.get("viewCount", 0)),
                    "profile_pic_url": snippet["thumbnails"].get("high", snippet["thumbnails"]["default"])["url"],
                    "profile_url": profile_link,
                    "recent_videos": recent_videos 
                }
            }
            return summary
            
        else:
            return {"error": "Channel not found or API key invalid"}
            
    except Exception as e:
        return {"error": f"API Request failed: {str(e)}"}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('-u', '--url', required=True, help="YouTube Channel ID or Handle (e.g. @MrBeast)")
    args = parser.parse_args()
    
    # robustly handle URL input if partial
    identifier = args.url
    
    # Strip full URL if provided
    if "youtube.com/" in identifier:
        if "/channel/" in identifier:
            identifier = identifier.split("/channel/")[1].split("/")[0]
        elif "/@" in identifier:
             identifier = "@" + identifier.split("/@")[1].split("/")[0]
        elif "/user/" in identifier:
             # Legacy user URL, hard to map directly without another API call type, 
             # but search might handle the username part.
             identifier = identifier.split("/user/")[1].split("/")[0]

    data = get_stats_via_api(identifier)
    print(json.dumps(data, indent=4))

if __name__ == "__main__":
    main()
