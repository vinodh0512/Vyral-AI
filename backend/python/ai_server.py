import sys
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any
import ollama

app = FastAPI()

# Allow connections from your Node.js backend and Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    user_input: str
    context: Optional[Dict[str, Any]] = None

@app.get("/")
async def root():
    return {"message": "Python AI Server (Ollama) is LIVE"}

@app.post("/chat")
async def chat_with_ai(data: ChatRequest):
    try:
        messages_payload = []

        # RAG: Inject Enhanced Context if provided
        if data.context:
            # Extract basic info
            name = data.context.get('name', 'Unknown')
            primary_platform = data.context.get('primaryPlatform', 'Unknown')
            niche = data.context.get('niche', 'General')
            
            # Extract platform-specific data
            instagram = data.context.get('instagram', {})
            youtube = data.context.get('youtube', {})
            
            # Build comprehensive context string
            context_sections = []
            context_sections.append(f"📊 INFLUENCER PROFILE: {name}")
            context_sections.append("─" * 50)
            context_sections.append(f"• Primary Platform: {primary_platform}")
            context_sections.append(f"• Content Niche: {niche}")
            context_sections.append("")
            
            # Instagram Section
            if instagram.get('hasData', False):
                context_sections.append("📱 INSTAGRAM METRICS:")
                followers = instagram.get('followers', 0)
                posts = instagram.get('posts', 0)
                avg_likes = instagram.get('avgLikes', 0)
                engagement_rate = instagram.get('engagementRate', 0)
                verified = instagram.get('verified', False)
                
                context_sections.append(f"  • Followers: {followers:,}" if followers > 0 else "  • Followers: Not available")
                context_sections.append(f"  • Total Posts: {posts}")
                if avg_likes > 0:
                    context_sections.append(f"  • Average Likes per Post: {avg_likes:,}")
                if engagement_rate > 0:
                    context_sections.append(f"  • Engagement Rate: {engagement_rate}%")
                if verified:
                    context_sections.append("  • ✓ Verified Account")
                context_sections.append("")
            
            # YouTube Section
            if youtube.get('hasData', False):
                context_sections.append("🎥 YOUTUBE METRICS:")
                subscribers = youtube.get('subscribers', 0)
                total_views = youtube.get('totalViews', 0)
                video_count = youtube.get('videoCount', 0)
                avg_views = youtube.get('avgViewsPerVideo', 0)
                
                context_sections.append(f"  • Subscribers: {subscribers:,}" if subscribers > 0 else "  • Subscribers: Not available")
                if total_views > 0:
                    context_sections.append(f"  • Total Views: {total_views:,}")
                context_sections.append(f"  • Total Videos: {video_count}")
                if avg_views > 0:
                    context_sections.append(f"  • Average Views per Video: {avg_views:,}")
                context_sections.append("")
            
            context_sections.append("─" * 50)
            
            # Build the system prompt with rich context
            system_prompt = (
                f"You are an expert AI assistant for BotFree AI, an Influencer Marketing platform. "
                f"You specialize in analyzing influencer performance, detecting fake engagement, and providing strategic marketing insights.\n\n"
                + "\n".join(context_sections) + "\n"
                f"INSTRUCTIONS:\n"
                f"1. Use the above data from BOTH platforms to provide comprehensive insights\n"
                f"2. Compare Instagram vs YouTube performance when both are available\n"
                f"3. Calculate and mention relevant metrics (engagement rate, reach potential, ROI)\n"
                f"4. Assess the influencer's suitability for brand partnerships on each platform\n"
                f"5. Identify any red flags (low engagement, suspicious patterns) or strengths\n"
                f"6. Provide actionable, data-backed recommendations\n"
                f"7. Be concise but thorough in your analysis\n\n"
                f"Answer the user's question with professional expertise and data-backed reasoning."
            )
            messages_payload.append({'role': 'system', 'content': system_prompt})
        else:
            # Enhanced General System Prompt
            messages_payload.append({
                'role': 'system', 
                'content': (
                    "You are an expert AI assistant for BotFree AI, an Influencer Marketing platform. "
                    "Your expertise includes:\n"
                    "• Multi-platform influencer vetting (Instagram, YouTube, etc.)\n"
                    "• Campaign strategy and ROI optimization\n"
                    "• Social media trends and audience insights\n"
                    "• Detecting fake followers and engagement fraud\n"
                    "• Brand-influencer matching and collaboration strategies\n\n"
                    "Provide professional, actionable advice. When users mention an influencer (e.g., @username), "
                    "I will provide you with their real-time analytics data across all platforms for accurate analysis."
                )
            })
        
        # Add User Message
        messages_payload.append({'role': 'user', 'content': data.user_input})

        print(f"🧠 Sending to Ollama Llama3 with enhanced multi-platform RAG context") # Debug log

        # Call Ollama (Llama3)
        response = ollama.chat(model='llama3', messages=messages_payload)
        
        return {"reply": response['message']['content']}

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return {"reply": f"Error interacting with AI Brain: {str(e)}"}

if __name__ == "__main__":
    # Running on 8080 to not conflict with React (5173) or Node (5000)
    uvicorn.run(app, host="127.0.0.1", port=8080)
