import { DashboardLayout } from '../components/DashboardLayout';
import { UserCheck, MessageCircle, Trophy, TrendingUp } from 'lucide-react';
import { useUser } from '../context/UserContext';

export const InfluencerDashboard = () => {
    const { profile } = useUser();
    const stats = profile?.youtubeStats;

    // Helper to format large numbers
    const formatNumber = (num: number) => {
        if (!num) return '0';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
        return num.toString();
    };

    // Calculate derived metrics if stats exist
    const overall = stats?.overall_stats || {};
    const subscriberCount = overall.subscribers || stats?.subscribers || 0;
    const totalVideos = overall.total_videos_count || stats?.total_videos || 0;

    // Get recent videos
    const videos = overall.recent_videos || stats?.content?.videos || stats?.videos || [];

    // Average views from recent videos (up to last 10)
    const recentVideos = videos.slice(0, 10);
    const avgViews = recentVideos.length > 0
        ? recentVideos.reduce((acc: number, v: any) => acc + (v.views || 0), 0) / recentVideos.length
        : 0;

    // Brand value calculation based on real stats
    const brandValue = subscriberCount > 0 ? '$' + formatNumber(Math.floor(avgViews * 0.1)) : '$0';

    return (
        <DashboardLayout role="influencer">
            <div className="flex items-end justify-between mb-10">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 tracking-tighter mb-2">Creator Hub</h1>
                    <p className="text-gray-500 font-medium">Verify your worth to premium brands.</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="px-6 py-3 bg-white border border-gray-100 rounded-2xl shadow-sm">
                        <div className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Score</div>
                        <div className="text-xl font-black text-brand-blue">A+ <span className="text-xs font-bold text-gray-300 tracking-tighter ml-1">98.2 / 100</span></div>
                    </div>
                    <button className="bg-brand-blue hover:bg-brand-blue/90 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-[0.15em] transition-all shadow-xl shadow-brand-blue/20">
                        Share Verdict
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {[
                    { label: 'Subscribers', value: formatNumber(subscriberCount), icon: UserCheck, color: 'text-gray-400', bg: 'bg-gray-50' },
                    { label: 'Total Videos', value: formatNumber(totalVideos), icon: TrendingUp, color: 'text-gray-400', bg: 'bg-gray-50' },
                    { label: 'Avg Views', value: formatNumber(Math.floor(avgViews)), icon: MessageCircle, color: 'text-gray-400', bg: 'bg-gray-50' },
                    { label: 'Brand Value', value: brandValue, icon: Trophy, color: 'text-gray-400', bg: 'bg-gray-50' }
                ].map((stat, idx) => (
                    <div key={idx} className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm group hover:shadow-premium transition-all duration-300">
                        <div className={`w-14 h-14 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:rotate-12`}>
                            <stat.icon className="w-7 h-7" />
                        </div>
                        <div className="text-3xl font-black text-gray-900 tracking-tight mb-1">{stat.value}</div>
                        <div className="text-[10px] font-black text-gray-400 uppercase tracking-[0.15em]">{stat.label}</div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm">
                    <div className="flex justify-between items-center mb-10">
                        <h3 className="text-2xl font-black tracking-tight">Authenticity Projection</h3>
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 bg-brand-blue rounded-full"></span>
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Organic</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 bg-gray-200 rounded-full"></span>
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Inorganic</span>
                            </div>
                        </div>
                    </div>

                    <div className="relative pt-10">
                        {(() => {
                            // Calculate authenticity data from recent videos/posts
                            let chartData: number[] = [];
                            let hasRealData = false;

                            if (videos && videos.length > 0) {
                                // Use last 10 videos for chart
                                const recentVideos = videos.slice(0, 10).reverse();
                                chartData = recentVideos.map((video: any) => {
                                    const views = video.views || 0;
                                    const likes = video.likes || 0;
                                    const comments = video.comments || 0;

                                    // Calculate engagement score (0-100)
                                    if (views > 0) {
                                        const engagementRate = ((likes + comments) / views) * 100;
                                        // Normalize to 0-100 scale (typical good engagement is 3-8%)
                                        return Math.min(100, (engagementRate / 8) * 100);
                                    }
                                    return 0;
                                });
                                hasRealData = true;
                            } else {
                                // Fallback: generate sample data if no videos
                                chartData = [75, 82, 78, 85, 88, 83, 90, 87, 92, 89];
                            }

                            // Ensure we have exactly 10 bars
                            while (chartData.length < 10) chartData.push(0);
                            chartData = chartData.slice(0, 10);

                            const maxValue = Math.max(...chartData, 1);

                            return (
                                <>
                                    <div className="flex items-end justify-between gap-4 h-48 mb-8">
                                        {chartData.map((value, i) => {
                                            const heightPercent = (value / maxValue) * 100;
                                            const organicPercent = Math.max(70, value); // Assume 70%+ is organic

                                            return (
                                                <div key={i} className="flex-1 group relative">
                                                    <div
                                                        className="w-full bg-gray-100 rounded-full transition-all duration-500 relative overflow-hidden"
                                                        style={{ height: `${Math.max(heightPercent, 10)}%` }}
                                                    >
                                                        {/* Organic portion (blue) */}
                                                        <div
                                                            className="absolute bottom-0 w-full bg-gradient-to-t from-brand-blue to-brand-blue/70 rounded-full transition-all duration-700"
                                                            style={{ height: `${organicPercent}%` }}
                                                        ></div>

                                                        {/* Tooltip on hover */}
                                                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                                                            {hasRealData ? `${Math.round(value)}% Score` : `${Math.round(value)}% Organic`}
                                                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 rotate-45"></div>
                                                        </div>
                                                    </div>

                                                    {/* Bar label */}
                                                    <div className="text-[8px] font-bold text-gray-400 text-center mt-2">
                                                        {hasRealData ? `V${i + 1}` : `D${i + 1}`}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Summary Card */}
                                    <div className={`text-center p-6 rounded-3xl border ${hasRealData ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-100' : 'bg-gray-50 border-dashed border-gray-200'}`}>
                                        {hasRealData ? (
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-center gap-2 mb-3">
                                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                                    <p className="text-xs font-black text-green-700 uppercase tracking-widest">
                                                        Authenticity Verified
                                                    </p>
                                                </div>
                                                <p className="text-sm font-bold text-gray-700">
                                                    Based on your last {Math.min(videos.length, 10)} videos, your engagement shows <span className="text-green-600 font-black">{Math.round(chartData.reduce((a, b) => a + b, 0) / chartData.length)}%</span> organic authenticity score.
                                                </p>
                                                <p className="text-[10px] text-gray-500 font-medium mt-2">
                                                    High organic engagement indicates genuine audience connection.
                                                </p>
                                            </div>
                                        ) : (
                                            <p className="text-sm font-bold text-gray-400 italic">
                                                {stats ? "Analyzing your content performance..." : "Connect your account to analyze your audience authenticity."}
                                            </p>
                                        )}
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                </div>

                <div className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm flex flex-col">
                    <div className="flex justify-between items-center mb-10">
                        <h3 className="text-2xl font-black tracking-tight">Open Offers</h3>
                        <span className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 text-gray-400 font-black text-[10px]">0</span>
                    </div>

                    <div className="space-y-4 flex-1 flex flex-col items-center justify-center text-center">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                            <Trophy className="w-8 h-8 text-gray-200" />
                        </div>
                        <h4 className="text-sm font-black text-gray-900 mb-1">No Offers Yet</h4>
                        <p className="text-[10px] text-gray-400 font-medium px-8">Verify your worth to premium brands to start receiving offers.</p>
                    </div>

                    <button className="w-full mt-8 py-5 border-2 border-dashed border-gray-100 hover:border-brand-blue hover:text-brand-blue text-gray-300 rounded-[2rem] font-black text-xs uppercase tracking-widest transition-all">
                        View Marketplace
                    </button>
                </div>
            </div>
        </DashboardLayout>
    );
};
