
"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { supabase } from "./lib/supabase";

const menu = [
  "Dashboard",
  "Chart Discussions",
  "Bull vs Bear",
  "Research",
  "Market Review",
  "Community",
];

const instruments = [
  "NIFTY 50", "BANKNIFTY", "SENSEX", "RELIANCE", "HDFCBANK",
  "ICICIBANK", "SBIN", "INFY", "TCS", "Tata motors", "OTHER",
];

const timeframes = ["5m", "15m", "30m", "1H", "4H", "Daily", "Weekly"];

const researchCategories = [
  "Technical Analysis",
  "Fundamental Analysis",
  "FII/DII Activity",
  "Options Data",
  "Sector Analysis",
  "Market News",
];

type Discussion = {
  id: string;
  title: string;
  market: string;
  timeframe: string;
  type: string;
  analysis: string;
  entry: string;
  stopLoss: string;
  target: string;
  chartImage?: string;
  people: number;
};

type Debate = {
  id: number;
  title: string;
  market: string;
  timeframe: string;
  bullArgument: string;
  bearArgument: string;
  bullVotes: number;
  bearVotes: number;
  myVote?: "Bullish" | "Bearish";
};

type MarketReview = {
  id: number;
  date: string;
  market: string;
  timeframe: string;
  prediction: string;
  actualMovement: string;
  outcome: "Correct" | "Partially Correct" | "Incorrect";
  reason: string;
  lesson: string;
};

type ResearchComment = {
  id: number;
  name: string;
  text: string;
  date: string;
};

type ResearchPost = {
  id: number;
  title: string;
  market: string;
  category: string;
  timeframe: string;
  content: string;
  image?: string;
  author: string;
  date: string;
  likes: number;
  liked: boolean;
  bookmarked: boolean;
  comments: ResearchComment[];
};

type CommunityComment = {
  id: number;
  name: string;
  text: string;
  date: string;
};

type CommunityPost = {
  id: number;
  title: string;
  market: string;
  content: string;
  image?: string;
  author: string;
  date: string;
  likes: number;
  liked: boolean;
  comments: CommunityComment[];
};

type ChatMessage = {
  id: number;
  name: string;
  message: string;
  time: string;
};

const STORAGE_KEY = "tradercollab_discussions";
const DEBATE_STORAGE_KEY = "tradercollab_debates";
const REVIEW_STORAGE_KEY = "tradercollab_market_reviews";
const RESEARCH_STORAGE_KEY = "tradercollab_research_posts";
const COMMUNITY_STORAGE_KEY = "tradercollab_community_posts";
const JOINED_STORAGE_KEY = "tradercollab_joined_discussions";

const initialDiscussions: Discussion[] = [
  {
    id: "1",
    title: "NIFTY 50 — Breakout or Bull Trap?",
    market: "NIFTY 50",
    timeframe: "15m",
    type: "Bullish",
    analysis: "Watching resistance breakout and volume confirmation.",
    entry: "26000",
    stopLoss: "25900",
    target: "26200",
    people: 8,
  },
  {
    id: "2",
    title: "Bank Nifty — Key support zone analysis",
    market: "BANKNIFTY",
    timeframe: "1H",
    type: "Bearish",
    analysis: "Looking for rejection near the resistance zone.",
    entry: "59000",
    stopLoss: "59200",
    target: "58600",
    people: 5,
  },
  {
    id: "3",
    title: "Reliance — Institutional activity",
    market: "RELIANCE",
    timeframe: "Daily",
    type: "Bullish",
    analysis: "Studying the daily structure and volume.",
    entry: "1500",
    stopLoss: "1470",
    target: "1560",
    people: 4,
  },
];

const demoParticipants = [
  { name: "You", initials: "YO", role: "Host", color: "bg-sky-500" },
  { name: "Arun Kumar", initials: "AK", role: "Trader", color: "bg-indigo-500" },
  { name: "Priya S", initials: "PS", role: "Trader", color: "bg-pink-500" },
  { name: "Rahul M", initials: "RM", role: "Trader", color: "bg-emerald-500" },
];

function formatDate() {
  return new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image."));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      reject(new Error("Image size must be below 5 MB."));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1200 / image.width);

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Unable to process image."));
          return;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };

      image.onerror = () => reject(new Error("Unable to read this image."));
      image.src = reader.result as string;
    };

    reader.onerror = () => reject(new Error("Image upload failed."));
    reader.readAsDataURL(file);
  });
}

function SectionContent({
  section,
  discussions,
  debates,
  reviews,
  researchPosts,
  communityPosts,
  selectedDiscussionId,
  joinedIds,
  onSelectDiscussion,
  onCreate,
  onJoin,
  onLeave,
  onNavigateToDiscussion,
  onCreateDebate,
  onVote,
  onCreateReview,
  onCreateResearch,
  onLikeResearch,
  onBookmarkResearch,
  onCommentResearch,
  onCreateCommunity,
  onLikeCommunity,
  onCommentCommunity,
  onDeleteCommunity,
}: {
  section: string;
  discussions: Discussion[];
  debates: Debate[];
  reviews: MarketReview[];
  researchPosts: ResearchPost[];
  communityPosts: CommunityPost[];
  selectedDiscussionId: string | null;
  joinedIds: string[];
  onSelectDiscussion: (id: string | null) => void;
  onCreate: (item: Discussion) => void;
  onJoin: (id: string) => void;
  onLeave: (id: string) => void;
  onNavigateToDiscussion: () => void;
  onCreateDebate: (item: Debate) => void;
  onVote: (id: number, vote: "Bullish" | "Bearish") => void;
  onCreateReview: (item: MarketReview) => void;
  onCreateResearch: (item: ResearchPost) => void;
  onLikeResearch: (id: number) => void;
  onBookmarkResearch: (id: number) => void;
  onCommentResearch: (id: number, comment: ResearchComment) => void;
  onCreateCommunity: (item: CommunityPost) => void;
  onLikeCommunity: (id: number) => void;
  onCommentCommunity: (id: number, comment: CommunityComment) => void;
  onDeleteCommunity: (id: number) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  useEffect(() => {
  if (section !== "Chart Discussions" || !selectedDiscussionId) {
    return;
  }

  let cancelled = false;
  let activityId: string | null = null;
  const startedAt = Date.now();

  async function startTracking() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || cancelled) return;
    console.log("Logged-in email:", user.email);
console.log("Logged-in user ID:", user.id);
    console.log("TraderCollab authenticated user ID:", user.id);

    const { data, error } = await supabase
      .from("discussion_activity")
      .insert({
        discussion_id: selectedDiscussionId,
        user_id: user.id,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Activity tracking error:", error.message);
      return;
    }

    activityId = data.id;

    if (cancelled) {
      await saveTime();
    }
  }

  async function saveTime() {
    if (!activityId) return;

    const seconds = Math.max(
      1,
      Math.round((Date.now() - startedAt) / 1000)
    );

    await supabase
      .from("discussion_activity")
      .update({ time_spent_seconds: seconds })
      .eq("id", activityId);
  }

  startTracking();

  return () => {
    cancelled = true;
    saveTime();
  };
}, [section, selectedDiscussionId]);
  const activityIdRef = useRef<string | null>(null);
  const activityStartedAtRef = useRef<number | null>(null);

  const [title, setTitle] = useState("");
  const [market, setMarket] = useState("NIFTY 50");
  const [timeframe, setTimeframe] = useState("15m");
  const [type, setType] = useState("Bullish");
  const [analysis, setAnalysis] = useState("");
  const [entry, setEntry] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [target, setTarget] = useState("");
  const [chartImage, setChartImage] = useState("");
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState("");

  const [showDebateForm, setShowDebateForm] = useState(false);
const [debateTitle, setDebateTitle] = useState("");
const [debateMarket, setDebateMarket] = useState("NIFTY 50");
const [debateTimeframe, setDebateTimeframe] = useState("15m");
const [bullArgument, setBullArgument] = useState("");
const [bearArgument, setBearArgument] = useState("");

const [showReviewForm, setShowReviewForm] = useState(false);
const [reviewDate, setReviewDate] = useState("");

useEffect(() => {
  setReviewDate(new Date().toISOString().slice(0, 10));
}, []);

const [reviewMarket, setReviewMarket] = useState("NIFTY 50");
const [reviewTimeframe, setReviewTimeframe] = useState("15m");
const [prediction, setPrediction] = useState("Bullish");
const [actualMovement, setActualMovement] = useState("");
const [reviewOutcome, setReviewOutcome] =
  useState<MarketReview["outcome"]>("Correct");
const [reviewReason, setReviewReason] = useState("");
const [reviewLesson, setReviewLesson] = useState("");

  const [showResearchForm, setShowResearchForm] = useState(false);
  const [researchTitle, setResearchTitle] = useState("");
  const [researchMarket, setResearchMarket] = useState("NIFTY 50");
  const [researchCategory, setResearchCategory] = useState("Technical Analysis");
  const [researchTimeframe, setResearchTimeframe] = useState("15m");
  const [researchContent, setResearchContent] = useState("");
  const [researchImage, setResearchImage] = useState("");
  const [researchImageLoading, setResearchImageLoading] = useState(false);
  const [researchImageError, setResearchImageError] = useState("");
  const [researchSearch, setResearchSearch] = useState("");
  const [researchFilter, setResearchFilter] = useState("All");
  const [researchTab, setResearchTab] = useState("All posts");
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});

  const [communityTitle, setCommunityTitle] = useState("");
  const [communityMarket, setCommunityMarket] = useState("NIFTY 50");
  const [communityContent, setCommunityContent] = useState("");
  const [communityImage, setCommunityImage] = useState("");
  const [communityImageLoading, setCommunityImageLoading] = useState(false);
  const [communityImageError, setCommunityImageError] = useState("");
  const [communitySearch, setCommunitySearch] = useState("");
  const [communityFilter, setCommunityFilter] = useState("All");
  const [communityComments, setCommunityComments] =
    useState<Record<number, string>>({});

  const [liveSessionId, setLiveSessionId] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [sharingScreen, setSharingScreen] = useState(false);
  const [liveError, setLiveError] = useState("");
  const [liveParticipants, setLiveParticipants] = useState<
  { userId: string; username: string }[]
>([]);

const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
  {
    id: 1,
    name: "Arun Kumar",
    message: "What confirmation are you looking for above resistance?",
    time: "10:30",
  },
  {
    id: 2,
    name: "Priya S",
    message: "I am watching volume and the 15-minute candle close.",
    time: "10:32",
  },
]);


useEffect(() => {
  console.log("TraderCollab liveSessionId:", liveSessionId);
  if (!liveSessionId) {
    setLiveParticipants([]);
    return;
  }

  let cancelled = false;
  let channel: ReturnType<typeof supabase.channel> | null = null;

  async function joinPresence() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || cancelled) return;

    const username =
      typeof user.user_metadata?.username === "string"
        ? user.user_metadata.username
        : user.email?.split("@")[0] || "Trader";

    const roomChannel = supabase.channel(
      `live-room:${liveSessionId}`,
      {
        config: {
          presence: { key: user.id },
        },
      }
    );

    channel = roomChannel;

    roomChannel
      .on("presence", { event: "sync" }, () => {
        if (cancelled) return;

        const presence = roomChannel.presenceState<{
          userId: string;
          username: string;
        }>();

        const participants = Object.values(presence).flat();

setLiveParticipants(participants);
      })
      .subscribe(async (status) => {
        console.log("Presence subscription status:", status);
        if (status === "SUBSCRIBED" && !cancelled) {
          await roomChannel.track({
            userId: user.id,
            username,
          });

          console.log("Presence state:", roomChannel.presenceState());
        }
      });
  }

  joinPresence();

  return () => {
    cancelled = true;

    if (channel) {
      void supabase.removeChannel(channel);
    }

    setLiveParticipants([]);
  };
}, [liveSessionId]);

  const [chatInput, setChatInput] = useState("");

  const micStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);

  function stopMedia() {
    micStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    micStreamRef.current = null;
    screenStreamRef.current = null;

    if (screenVideoRef.current) screenVideoRef.current.srcObject = null;

    setMicOn(false);
    setSharingScreen(false);
  }

  function endLiveRoom() {
    stopMedia();
    setLiveSessionId(null);
    setLiveError("");
  }

  useEffect(() => {
    return () => {
      micStreamRef.current?.getTracks().forEach((track) => track.stop());
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function handleImage(
    event: ChangeEvent<HTMLInputElement>,
    setImage: (value: string) => void,
    setLoading: (value: boolean) => void,
    setError: (value: string) => void
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setImage("");
    setLoading(true);

    try {
      setImage(await compressImage(file));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setLoading(false);
      event.target.value = "";
    }
  }

  function createDiscussion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const item: Discussion = {
      id: crypto.randomUUID(),
      title: title.trim(),
      market,
      timeframe,
      type,
      analysis: analysis.trim(),
      entry,
      stopLoss,
      target,
      chartImage: chartImage || undefined,
      people: 1,
    };

    onCreate(item);
    onSelectDiscussion(item.id);
    setShowForm(false);
    setTitle("");
    setAnalysis("");
    setEntry("");
    setStopLoss("");
    setTarget("");
    setType("Bullish");
    setChartImage("");
    setImageError("");
  }

  function joinDiscussion(id: string) {
    onJoin(id);
  }

 function openDiscussion(id: string) {
  onSelectDiscussion(id);
  onNavigateToDiscussion();
}

  function createDebate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    onCreateDebate({
      id: Date.now(),
      title: debateTitle.trim(),
      market: debateMarket,
      timeframe: debateTimeframe,
      bullArgument: bullArgument.trim(),
      bearArgument: bearArgument.trim(),
      bullVotes: 0,
      bearVotes: 0,
    });

    setDebateTitle("");
    setBullArgument("");
    setBearArgument("");
    setShowDebateForm(false);
  }

  function createMarketReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    onCreateReview({
      id: Date.now(),
      date: reviewDate,
      market: reviewMarket,
      timeframe: reviewTimeframe,
      prediction,
      actualMovement: actualMovement.trim(),
      outcome: reviewOutcome,
      reason: reviewReason.trim(),
      lesson: reviewLesson.trim(),
    });

    setShowReviewForm(false);
    setReviewDate(new Date().toISOString().slice(0, 10));
    setActualMovement("");
    setReviewReason("");
    setReviewLesson("");
  }

  function createResearchPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    onCreateResearch({
      id: Date.now(),
      title: researchTitle.trim(),
      market: researchMarket,
      category: researchCategory,
      timeframe: researchTimeframe,
      content: researchContent.trim(),
      image: researchImage || undefined,
      author: "You",
      date: formatDate(),
      likes: 0,
      liked: false,
      bookmarked: false,
      comments: [],
    });

    setResearchTitle("");
    setResearchContent("");
    setResearchImage("");
    setResearchImageError("");
    setShowResearchForm(false);
    setResearchTab("All posts");
    setResearchFilter("All");
    setResearchSearch("");
  }

  function submitResearchComment(event: FormEvent<HTMLFormElement>, postId: number) {
    event.preventDefault();
    const value = (commentInputs[postId] || "").trim();
    if (!value) return;

    onCommentResearch(postId, {
      id: Date.now(),
      name: "You",
      text: value,
      date: formatDate(),
    });

    setCommentInputs((previous) => ({ ...previous, [postId]: "" }));
  }

  function createCommunityPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    onCreateCommunity({
      id: Date.now(),
      title: communityTitle.trim(),
      market: communityMarket,
      content: communityContent.trim(),
      image: communityImage || undefined,
      author: "You",
      date: formatDate(),
      likes: 0,
      liked: false,
      comments: [],
    });

    setCommunityTitle("");
    setCommunityContent("");
    setCommunityImage("");
    setCommunityImageError("");
  }

  function submitCommunityComment(
    event: FormEvent<HTMLFormElement>,
    postId: number
  ) {
    event.preventDefault();
    const value = (communityComments[postId] || "").trim();
    if (!value) return;

    onCommentCommunity(postId, {
      id: Date.now(),
      name: "You",
      text: value,
      date: formatDate(),
    });

    setCommunityComments((previous) => ({ ...previous, [postId]: "" }));
  }

  async function toggleMicrophone() {
    setLiveError("");

    if (micOn) {
      micStreamRef.current?.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
      setMicOn(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      setMicOn(true);
    } catch {
      setLiveError("Microphone permission was denied or no microphone was found.");
    }
  }

  async function startScreenSharing() {
    setLiveError("");

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      screenStreamRef.current = stream;

      if (screenVideoRef.current) screenVideoRef.current.srcObject = stream;

      setSharingScreen(true);

      stream.getVideoTracks()[0].addEventListener("ended", () => {
        screenStreamRef.current = null;
        setSharingScreen(false);
      });
    } catch {
      setLiveError("Screen sharing was cancelled or permission was denied.");
      setSharingScreen(false);
    }
  }

  function sendChatMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = chatInput.trim();
    if (!message) return;

    setChatMessages((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: "You",
        message,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);

    setChatInput("");
  }

  // DASHBOARD
  if (section === "Dashboard") {
    return (
      <>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Active discussions", String(discussions.length)],
            ["Traders participating", String(discussions.reduce((sum, item) => sum + item.people, 0))],
            ["Research posts", String(researchPosts.length)],
            ["Market reviews", String(reviews.length)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#141f34] to-[#0e1728] p-5 shadow-xl transition hover:-translate-y-1 hover:border-sky-400/25">
              <p className="text-sm text-slate-400">{label}</p>
              <p className="mt-3 text-3xl font-bold">{value}</p>
              <p className="mt-2 text-xs text-slate-500">Your browser data</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Discover & participate</p>
              <h3 className="mt-2 text-xl font-bold">Live chart discussions</h3>
              <p className="mt-1 text-sm text-slate-400">
                Explore trading ideas and join a discussion directly from your Dashboard.
              </p>
            </div>
            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-300">
              {discussions.length} rooms
            </span>
          </div>

          <div className="space-y-4">
            {discussions.slice(0, 10).map((item) => (
              <div key={item.id} className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#142038] to-[#101a2c] p-5 transition hover:border-sky-400/30">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-cyan-400">
                    {item.market} · {item.timeframe}
                  </p>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    item.type === "Bullish"
                      ? "bg-emerald-400/10 text-emerald-400"
                      : "bg-red-400/10 text-red-400"
                  }`}>
                    {item.type}
                  </span>
                </div>

                <h4 className="mt-3 text-lg font-bold">{item.title}</h4>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">
                  {item.analysis}
                </p>

                {item.chartImage && (
                  <p className="mt-3 text-xs text-cyan-400">📊 Chart screenshot attached</p>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
                  <p className="text-xs text-slate-500">
                    👥 {item.people} participants
                  </p>

                  <button
                    onClick={() => openDiscussion(item.id)}
                    className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-5 py-3 text-sm font-bold text-[#06101f] transition hover:brightness-110"
                  >
                    {joinedIds.includes(item.id) ? "Enter discussion →" : "Join discussion →"}
                  </button>
                </div>
              </div>
            ))}

            {discussions.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
                <p className="text-3xl">📊</p>
                <h4 className="mt-3 font-semibold">No discussions yet</h4>
                <p className="mt-2 text-sm text-slate-400">Create the first chart discussion to get started.</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-6">
          <h3 className="mb-4 text-lg font-semibold">Latest research</h3>
          {researchPosts.slice(0, 3).map((post) => (
            <div key={post.id} className="mb-3 rounded-xl bg-[#121e32] p-4">
              <p className="text-xs text-cyan-400">{post.category} · {post.market}</p>
              <h4 className="mt-2 font-semibold">{post.title}</h4>
            </div>
          ))}
          {researchPosts.length === 0 && <p className="text-sm text-slate-500">Your published research posts will appear here.</p>}
        </div>

        <div className="mt-6 rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-6">
          <h3 className="mb-4 text-lg font-semibold">Latest community posts</h3>
          {communityPosts.slice(0, 3).map((post) => (
            <div key={post.id} className="mb-3 rounded-xl bg-[#121e32] p-4">
              <p className="text-xs text-cyan-400">{post.market} · {post.author}</p>
              <h4 className="mt-2 font-semibold">{post.title}</h4>
            </div>
          ))}
          {communityPosts.length === 0 && <p className="text-sm text-slate-500">Community posts will appear here.</p>}
        </div>
      </>
    );
  }

  // CHART DISCUSSIONS
  if (section === "Chart Discussions") {
    const selected = discussions.find((item) => item.id === selectedDiscussionId);

    return (
      <div className="rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-5 shadow-2xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold">Collaborative Chart Analysis</h3>
            <p className="mt-2 text-sm text-slate-400">Share your analysis. Challenge other traders. Validate market views.</p>
          </div>
          <button onClick={() => { endLiveRoom(); setShowForm(!showForm); onSelectDiscussion(null); }} className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-5 py-3 font-bold text-[#06101f]">+ Create discussion</button>
        </div>

        {showForm && (
          <form onSubmit={createDiscussion} className="mt-6 space-y-5 rounded-2xl border border-sky-400/20 bg-[#14223a] p-5">
            <h3 className="text-lg font-semibold">Create a new discussion room</h3>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Discussion title" className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <select value={market} onChange={(e) => setMarket(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{instruments.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{timeframes.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {["Bullish", "Bearish"].map((item) => (
                <button key={item} type="button" onClick={() => setType(item)} className={`rounded-lg border p-3 font-semibold ${type === item ? item === "Bullish" ? "border-emerald-400 bg-emerald-400/10 text-emerald-400" : "border-red-400 bg-red-400/10 text-red-400" : "border-slate-700 text-slate-400"}`}>{item}</button>
              ))}
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-300">Upload chart screenshot</label>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => handleImage(e, setChartImage, setImageLoading, setImageError)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-sm text-slate-300" />
              <p className="mt-2 text-xs text-slate-500">Maximum file size: 5 MB.</p>
              {imageLoading && <p className="mt-2 text-sm text-cyan-400">Processing image...</p>}
              {imageError && <p className="mt-2 text-sm text-red-400">{imageError}</p>}
              {chartImage && <div className="mt-4"><img src={chartImage} alt="Chart preview" className="max-h-80 w-full rounded-lg border border-slate-700 object-contain" /><button type="button" onClick={() => setChartImage("")} className="mt-2 text-sm text-red-400">Remove image</button></div>}
            </div>
            <textarea required value={analysis} onChange={(e) => setAnalysis(e.target.value)} rows={4} placeholder="Your technical analysis..." className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                ["Entry level", entry, setEntry],
                ["Stop loss", stopLoss, setStopLoss],
                ["Target", target, setTarget],
              ].map(([label, value, setter]) => (
                <div key={label as string}>
                  <label className="mb-2 block text-sm text-slate-300">{label as string}</label>
                  <input value={value as string} onChange={(e) => (setter as (value: string) => void)(e.target.value)} placeholder="Optional" className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={imageLoading} className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-6 py-3 font-bold text-[#06101f] disabled:opacity-50">Publish discussion</button>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-white/10 px-5 py-3 text-slate-300">Cancel</button>
            </div>
          </form>
        )}

        {selected && !showForm && (
          <div className="mt-6 rounded-2xl border border-sky-400/20 bg-[#14223a] p-5 sm:p-6">
            <button onClick={() => { endLiveRoom(); onSelectDiscussion(null); }} className="mb-4 text-sm text-cyan-400">← Back to discussions</button>
            <p className={`text-xs font-semibold ${selected.type === "Bullish" ? "text-emerald-400" : "text-red-400"}`}>{selected.type} · {selected.market} · {selected.timeframe}</p>
            <h3 className="mt-2 text-xl font-semibold">{selected.title}</h3>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-300">{selected.analysis}</p>
            {selected.chartImage && <img src={selected.chartImage} alt="Shared trading chart" className="mt-5 max-h-[500px] w-full rounded-lg border border-slate-700 object-contain" />}
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[["Entry", selected.entry], ["Stop loss", selected.stopLoss], ["Target", selected.target]].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-[#091221] p-3">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 font-semibold">{value || "Not provided"}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-500">{selected.people} participants</p>

            <div className="mt-8 rounded-2xl border border-cyan-400/20 bg-[#091525] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">TraderCollab Live</p>
                  <h3 className="mt-2 text-xl font-bold">Live Discussion Room</h3>
                  <p className="mt-1 text-sm text-slate-400">Discuss this chart with other traders.</p>
                </div>
                <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-400">{liveSessionId === selected.id ? "Session active" : "Room ready"}</span>
              </div>

              {liveSessionId !== selected.id ? (
                <button
  onClick={() => {
    setLiveError("");
    onJoin(selected.id);
    setLiveSessionId(selected.id);
  }}
  className="mt-5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 font-bold text-[#06101f]"
>
  Enter live room
</button>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_280px]">
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#050b15]">
                      <div className="border-b border-white/10 px-4 py-3 text-sm font-semibold">Presentation stage</div>
                      <div className="flex min-h-[280px] items-center justify-center p-3">
                        {sharingScreen ? <video ref={screenVideoRef} autoPlay muted playsInline className="max-h-[520px] w-full rounded-lg object-contain" /> : selected.chartImage ? <img src={selected.chartImage} alt="Discussion chart" className="max-h-[520px] w-full rounded-lg object-contain" /> : <p className="text-center text-sm text-slate-500">Your discussion stage. Share your screen or upload a chart.</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3 rounded-2xl border border-white/10 bg-[#111d30] p-4">
                      <button onClick={toggleMicrophone} className={`rounded-xl px-5 py-3 text-sm font-semibold ${micOn ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-700 text-white"}`}>{micOn ? "🎙 Microphone on" : "🎤 Microphone off"}</button>
                      <button onClick={sharingScreen ? () => { screenStreamRef.current?.getTracks().forEach((track) => track.stop()); screenStreamRef.current = null; setSharingScreen(false); } : startScreenSharing} className="rounded-xl bg-slate-700 px-5 py-3 text-sm font-semibold text-white">{sharingScreen ? "Stop sharing" : "🖥 Share screen"}</button>
                      <button
  onClick={() => {
    if (liveSessionId) {
      onLeave(liveSessionId);
    }
    endLiveRoom();
  }}
  className="rounded-xl bg-red-500 px-5 py-3 text-sm font-bold text-white"
>
  Leave room
</button>
                    </div>
                    {liveError && <p className="rounded-lg bg-red-400/10 p-3 text-sm text-red-300">{liveError}</p>}
                    <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
                      <p className="text-sm font-semibold text-amber-300">Prototype mode — important</p>
                      <p className="mt-2 text-xs leading-6 text-slate-400">Your microphone and screen capture work only in this browser. The participant tiles and chat are demo content. Other traders cannot hear your microphone, see your screen or receive your chat messages yet. We will connect real multi-user communication in a later stage.</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-[#111d30] p-4">
                      <h4 className="font-semibold text-white">Participants</h4>
                      <div className="mt-4 space-y-3">
  {liveParticipants.length === 0 ? (
    <p className="text-sm text-slate-500">
      Waiting for traders to join...
    </p>
  ) : (
    liveParticipants.map((person, index) => (
      <div key={`${person.userId}-${person.username}-${index}`} className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500/20 text-xs font-bold text-cyan-300">
          {person.username.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-200">
            {person.username}
          </p>
          <p className="text-xs text-slate-500">In this room</p>
        </div>
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
      </div>
    ))
  )}
</div>

<p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-500">
  {liveParticipants.length} traders in this room
</p>
</div>
                    <div className="flex min-h-[380px] flex-col rounded-2xl border border-white/10 bg-[#111d30]">
                      <div className="border-b border-white/10 p-4">
                        <h4 className="font-semibold text-white">Discussion chat</h4>
                        <p className="mt-1 text-xs text-slate-500">Local demo chat</p>
                      </div>
                      <div className="max-h-[320px] flex-1 space-y-4 overflow-y-auto p-4">
                        {chatMessages.map((message) => (
                          <div key={message.id}>
                            <div className="flex justify-between gap-2">
                              <p className="text-xs font-semibold text-cyan-300">{message.name}</p>
                              <span className="text-[10px] text-slate-600">{message.time}</span>
                            </div>
                            <p className="mt-1 break-words text-sm leading-6 text-slate-400">{message.message}</p>
                          </div>
                        ))}
                      </div>
                      <form onSubmit={sendChatMessage} className="border-t border-white/10 p-3">
                        <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Write a message..." className="w-full rounded-xl border border-white/10 bg-[#091221] px-3 py-3 text-sm text-white" />
                        <button type="submit" className="mt-2 w-full rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 py-2.5 text-sm font-bold text-[#06101f]">Send message</button>
                      </form>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {!selected && !showForm && (
          <div className="mt-6 space-y-4">
            {discussions.map((item) => (
              <div key={item.id} className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#142038] to-[#101a2c] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-cyan-400">{item.market} · {item.timeframe}</p>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.type === "Bullish" ? "bg-emerald-400/10 text-emerald-400" : "bg-red-400/10 text-red-400"}`}>{item.type}</span>
                </div>
                <h4 className="mt-3 font-semibold">{item.title}</h4>
                <p className="mt-2 line-clamp-2 text-sm text-slate-400">{item.analysis}</p>
                {item.chartImage && <p className="mt-2 text-xs text-cyan-400">📊 Chart screenshot attached</p>}
                <p className="mt-3 text-xs text-slate-500">{item.people} participants</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button onClick={() => onSelectDiscussion(item.id)} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-200">View analysis</button>
                  <button
  onClick={() => openDiscussion(item.id)}
  className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 py-2.5 text-sm font-bold text-[#06101f]"
>
  {joinedIds.includes(item.id) ? "Enter discussion →" : "Join discussion →"}
</button>
                </div>
              </div>
            ))}
            {discussions.length === 0 && <p className="py-10 text-center text-slate-400">No discussions yet. Create the first one!</p>}
          </div>
        )}
      </div>
    );
  }

  // RESEARCH
  if (section === "Research") {
    const filteredPosts = researchPosts.filter((post) => {
      const matchesCategory = researchFilter === "All" || post.category === researchFilter;
      const matchesTab = researchTab === "All posts" ||
        (researchTab === "Bookmarked" && post.bookmarked) ||
        (researchTab === "My posts" && post.author === "You");
      const searchText = `${post.title} ${post.market} ${post.category} ${post.content}`.toLowerCase();
      return matchesCategory && matchesTab && searchText.includes(researchSearch.toLowerCase());
    });

    return (
      <div className="rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-5 shadow-2xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">TraderCollab Knowledge Hub</p>
            <h3 className="mt-2 text-2xl font-bold">Market Research</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Publish your market research, share evidence and learn from other traders.</p>
          </div>
          <button onClick={() => setShowResearchForm(!showResearchForm)} className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-5 py-3 font-bold text-[#06101f]">+ Publish research</button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-sky-400/20 bg-sky-400/5 p-4"><p className="text-sm text-slate-400">Research posts</p><p className="mt-2 text-2xl font-bold text-sky-300">{researchPosts.length}</p></div>
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4"><p className="text-sm text-slate-400">Total likes</p><p className="mt-2 text-2xl font-bold text-emerald-300">{researchPosts.reduce((sum, post) => sum + post.likes, 0)}</p></div>
          <div className="rounded-xl border border-indigo-400/20 bg-indigo-400/5 p-4"><p className="text-sm text-slate-400">Bookmarks</p><p className="mt-2 text-2xl font-bold text-indigo-300">{researchPosts.filter((post) => post.bookmarked).length}</p></div>
        </div>

        {showResearchForm && (
          <form onSubmit={createResearchPost} className="mt-6 space-y-5 rounded-2xl border border-sky-400/20 bg-gradient-to-br from-[#14223a] to-[#101a2c] p-5 sm:p-6">
            <div><h4 className="text-lg font-semibold">Publish a research post</h4><p className="mt-1 text-sm text-slate-400">Share your reasoning and evidence.</p></div>
            <input required maxLength={120} value={researchTitle} onChange={(e) => setResearchTitle(e.target.value)} placeholder="Research title" className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <select value={researchMarket} onChange={(e) => setResearchMarket(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{instruments.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={researchCategory} onChange={(e) => setResearchCategory(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{researchCategories.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={researchTimeframe} onChange={(e) => setResearchTimeframe(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{timeframes.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
            <textarea required minLength={20} rows={7} value={researchContent} onChange={(e) => setResearchContent(e.target.value)} placeholder="Explain your research, observations, levels and reasoning..." className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
            <div>
              <label className="mb-2 block text-sm text-slate-300">Attach chart or research image</label>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => handleImage(e, setResearchImage, setResearchImageLoading, setResearchImageError)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-sm text-slate-300" />
              <p className="mt-2 text-xs text-slate-500">Optional. Maximum file size: 5 MB.</p>
              {researchImageLoading && <p className="mt-2 text-sm text-cyan-400">Processing image...</p>}
              {researchImageError && <p className="mt-2 text-sm text-red-400">{researchImageError}</p>}
              {researchImage && <div className="mt-4"><img src={researchImage} alt="Research attachment preview" className="max-h-80 w-full rounded-xl border border-slate-700 object-contain" /><button type="button" onClick={() => setResearchImage("")} className="mt-2 text-sm text-red-400">Remove image</button></div>}
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={researchImageLoading} className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-6 py-3 font-bold text-[#06101f] disabled:opacity-50">Publish research</button>
              <button type="button" onClick={() => setShowResearchForm(false)} className="rounded-xl border border-white/10 px-5 py-3 text-slate-300">Cancel</button>
            </div>
          </form>
        )}

        <div className="mt-7 flex flex-wrap gap-2">
          {["All posts", "My posts", "Bookmarked"].map((tab) => (
            <button key={tab} onClick={() => setResearchTab(tab)} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${researchTab === tab ? "border-sky-400/40 bg-sky-400/10 text-sky-300" : "border-white/10 text-slate-400 hover:bg-white/5"}`}>{tab}</button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_240px]">
          <input value={researchSearch} onChange={(e) => setResearchSearch(e.target.value)} placeholder="Search research..." className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
          <select value={researchFilter} onChange={(e) => setResearchFilter(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white"><option>All</option>{researchCategories.map((item) => <option key={item}>{item}</option>)}</select>
        </div>

        <div className="mt-6 space-y-5">
          {filteredPosts.map((post) => (
            <article key={post.id} className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#142038] to-[#101a2c] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2"><span className="rounded-full bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-300">{post.category}</span><span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">{post.market}</span><span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">{post.timeframe}</span></div>
                <span className="text-xs text-slate-500">{post.date}</span>
              </div>
              <h4 className="mt-4 text-xl font-bold text-white">{post.title}</h4>
              <p className="mt-2 text-xs text-slate-500">Published by {post.author}</p>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-300">{post.content}</p>
              {post.image && <img src={post.image} alt="Research chart attachment" className="mt-5 max-h-[480px] w-full rounded-xl border border-white/10 bg-[#080d19] object-contain" />}
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                <button onClick={() => onLikeResearch(post.id)} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${post.liked ? "border-pink-400/40 bg-pink-400/10 text-pink-300" : "border-white/10 text-slate-300"}`}>{post.liked ? "♥ Liked" : "♡ Like"} · {post.likes}</button>
                <button onClick={() => onBookmarkResearch(post.id)} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${post.bookmarked ? "border-amber-400/40 bg-amber-400/10 text-amber-300" : "border-white/10 text-slate-300"}`}>{post.bookmarked ? "★ Saved" : "☆ Bookmark"}</button>
                <span className="text-xs text-slate-500">{post.comments.length} comments</span>
              </div>
              <div className="mt-5 rounded-xl border border-white/5 bg-[#0b1424] p-4">
                <h5 className="font-semibold text-slate-200">Discussion</h5>
                {post.comments.map((comment) => <div key={comment.id} className="mt-3 rounded-lg bg-white/[0.03] p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-semibold text-cyan-300">{comment.name}</p><span className="text-xs text-slate-600">{comment.date}</span></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{comment.text}</p></div>)}
                {post.comments.length === 0 && <p className="mt-3 text-sm text-slate-500">No comments yet. Start the discussion.</p>}
                <form onSubmit={(event) => submitResearchComment(event, post.id)} className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input value={commentInputs[post.id] || ""} onChange={(e) => setCommentInputs((previous) => ({ ...previous, [post.id]: e.target.value }))} placeholder="Write a comment..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#091221] px-3 py-3 text-sm text-white" />
                  <button type="submit" className="rounded-xl bg-sky-400 px-5 py-3 text-sm font-bold text-[#06101f]">Comment</button>
                </form>
              </div>
            </article>
          ))}
          {filteredPosts.length === 0 && <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center"><div className="text-4xl">📚</div><h4 className="mt-4 font-semibold text-white">No research posts found</h4><p className="mt-2 text-sm text-slate-400">Try another search or publish the first research post.</p></div>}
        </div>
        <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4"><p className="text-sm font-semibold text-amber-300">Research prototype notice</p><p className="mt-2 text-xs leading-6 text-slate-400">Posts, likes, comments and bookmarks are stored in this browser only. Other traders cannot see or interact with them yet.</p></div>
      </div>
    );
  }

  // BULL VS BEAR
  if (section === "Bull vs Bear") {
    return (
      <div className="rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-5 shadow-2xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-widest text-cyan-400">TraderCollab Research Arena</p><h3 className="mt-2 text-2xl font-bold">Bull vs Bear Debate</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Two opposing market views. One shared discussion. Vote for the argument you find more convincing.</p></div>
          <button onClick={() => setShowDebateForm(!showDebateForm)} className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-5 py-3 font-bold text-[#06101f]">+ Create debate</button>
        </div>

        {showDebateForm && (
          <form onSubmit={createDebate} className="mt-6 space-y-5 rounded-2xl border border-sky-400/20 bg-[#14223a] p-5">
            <h4 className="text-lg font-semibold">Start a new market debate</h4>
            <input required maxLength={100} value={debateTitle} onChange={(e) => setDebateTitle(e.target.value)} placeholder="Example: Will NIFTY break resistance?" className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <select value={debateMarket} onChange={(e) => setDebateMarket(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{instruments.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={debateTimeframe} onChange={(e) => setDebateTimeframe(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{timeframes.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4"><label className="mb-2 block font-semibold text-emerald-400">🟢 Bullish argument</label><textarea required minLength={10} value={bullArgument} onChange={(e) => setBullArgument(e.target.value)} rows={6} placeholder="Why could the market move higher?" className="w-full rounded-xl border border-emerald-400/20 bg-[#091221] p-3 text-sm text-white" /></div>
              <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-4"><label className="mb-2 block font-semibold text-red-400">🔴 Bearish argument</label><textarea required minLength={10} value={bearArgument} onChange={(e) => setBearArgument(e.target.value)} rows={6} placeholder="Why could the market move lower?" className="w-full rounded-xl border border-red-400/20 bg-[#091221] p-3 text-sm text-white" /></div>
            </div>
            <div className="flex flex-wrap gap-3"><button type="submit" className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-6 py-3 font-bold text-[#06101f]">Publish debate</button><button type="button" onClick={() => setShowDebateForm(false)} className="rounded-xl border border-white/10 px-5 py-3 text-slate-300">Cancel</button></div>
          </form>
        )}

        <div className="mt-6 space-y-5">
          {debates.map((debate) => {
            const total = debate.bullVotes + debate.bearVotes;
            const bullPercent = total ? Math.round((debate.bullVotes / total) * 100) : 0;
            const bearPercent = total ? 100 - bullPercent : 0;
            return (
              <article key={debate.id} className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#142038] to-[#101a2c] p-5">
                <div className="flex flex-wrap justify-between gap-2"><p className="text-xs font-semibold text-cyan-400">{debate.market} · {debate.timeframe}</p><span className="text-xs text-slate-400">{total} votes</span></div>
                <h4 className="mt-3 text-lg font-bold">{debate.title}</h4>
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4"><p className="font-bold text-emerald-400">🟢 Bullish case</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{debate.bullArgument}</p></div>
                  <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-4"><p className="font-bold text-red-400">🔴 Bearish case</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{debate.bearArgument}</p></div>
                </div>
                <div className="mt-5"><div className="mb-2 flex justify-between text-xs"><span className="font-semibold text-emerald-400">Bullish {bullPercent}%</span><span className="font-semibold text-red-400">Bearish {bearPercent}%</span></div><div className="flex h-3 overflow-hidden rounded-full bg-red-500/30"><div className="bg-emerald-400 transition-all" style={{ width: `${bullPercent}%` }} /></div><p className="mt-2 text-xs text-slate-500">{debate.bullVotes} bullish votes · {debate.bearVotes} bearish votes</p></div>
                <div className="mt-5 border-t border-white/10 pt-4"><p className="mb-3 text-sm font-semibold text-slate-300">Which argument is more convincing?</p><div className="flex flex-wrap gap-3"><button onClick={() => onVote(debate.id, "Bullish")} className={`rounded-xl border px-5 py-3 text-sm font-bold ${debate.myVote === "Bullish" ? "border-emerald-400 bg-emerald-400/20 text-emerald-300" : "border-emerald-400/30 text-emerald-400"}`}>{debate.myVote === "Bullish" ? "✓ Voted Bullish" : "Vote Bullish"}</button><button onClick={() => onVote(debate.id, "Bearish")} className={`rounded-xl border px-5 py-3 text-sm font-bold ${debate.myVote === "Bearish" ? "border-red-400 bg-red-400/20 text-red-300" : "border-red-400/30 text-red-400"}`}>{debate.myVote === "Bearish" ? "✓ Voted Bearish" : "Vote Bearish"}</button></div><p className="mt-3 text-xs text-slate-500">You can change your vote. Your latest vote is counted.</p></div>
              </article>
            );
          })}
          {debates.length === 0 && <p className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-slate-400">No debates yet. Start the first debate.</p>}
        </div>
        <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4"><p className="text-sm font-semibold text-amber-300">How voting works in this version</p><p className="mt-2 text-xs leading-6 text-slate-400">Votes are saved in this browser only. This is a working prototype, not yet a shared public voting system.</p></div>
      </div>
    );
  }

  // MARKET REVIEW
  if (section === "Market Review") {
    const correctCount = reviews.filter((r) => r.outcome === "Correct").length;
    const partialCount = reviews.filter((r) => r.outcome === "Partially Correct").length;
    const incorrectCount = reviews.filter((r) => r.outcome === "Incorrect").length;
    const accuracy = reviews.length ? Math.round(((correctCount + partialCount * 0.5) / reviews.length) * 100) : 0;

    return (
      <div className="rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-5 shadow-2xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-cyan-400">TraderCollab Learning Journal</p><h3 className="mt-2 text-2xl font-bold">Post-Market Review</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Compare your market prediction with what actually happened. Learn from correct calls and mistakes.</p></div><button onClick={() => setShowReviewForm(!showReviewForm)} className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-5 py-3 font-bold text-[#06101f]">+ Add market review</button></div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[["Correct predictions", correctCount, "text-emerald-400"], ["Partially correct", partialCount, "text-amber-300"], ["Incorrect predictions", incorrectCount, "text-red-400"], ["Review accuracy score", `${accuracy}%`, "text-sky-300"]].map(([label, value, color]) => <div key={label as string} className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="text-sm text-slate-400">{label}</p><p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p></div>)}
        </div>

        {showReviewForm && (
          <form onSubmit={createMarketReview} className="mt-6 space-y-5 rounded-2xl border border-sky-400/20 bg-[#14223a] p-5">
            <div><h4 className="text-lg font-semibold">Record your market prediction</h4><p className="mt-1 text-sm text-slate-400">Be honest about the result. The purpose is to improve your decision-making.</p></div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input type="date" required value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
              <select value={reviewMarket} onChange={(e) => setReviewMarket(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{instruments.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={reviewTimeframe} onChange={(e) => setReviewTimeframe(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{timeframes.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={prediction} onChange={(e) => setPrediction(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white"><option>Bullish</option><option>Bearish</option><option>Sideways</option></select>
            </div>
            <textarea required minLength={5} value={actualMovement} onChange={(e) => setActualMovement(e.target.value)} rows={3} placeholder="What actually happened?" className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
            <div><label className="mb-2 block text-sm text-slate-300">Prediction outcome</label><div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{(["Correct", "Partially Correct", "Incorrect"] as const).map((item) => <button key={item} type="button" onClick={() => setReviewOutcome(item)} className={`rounded-xl border p-3 text-sm font-semibold ${reviewOutcome === item ? item === "Correct" ? "border-emerald-400 bg-emerald-400/10 text-emerald-400" : item === "Partially Correct" ? "border-amber-400 bg-amber-400/10 text-amber-300" : "border-red-400 bg-red-400/10 text-red-400" : "border-white/10 text-slate-400"}`}>{item}</button>)}</div></div>
            <textarea required minLength={5} value={reviewReason} onChange={(e) => setReviewReason(e.target.value)} rows={3} placeholder="Why did the prediction work or fail?" className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
            <textarea required minLength={5} value={reviewLesson} onChange={(e) => setReviewLesson(e.target.value)} rows={3} placeholder="What did you learn?" className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white" />
            <div className="flex flex-wrap gap-3"><button type="submit" className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-6 py-3 font-bold text-[#06101f]">Save market review</button><button type="button" onClick={() => setShowReviewForm(false)} className="rounded-xl border border-white/10 px-5 py-3 text-slate-300">Cancel</button></div>
          </form>
        )}

        <div className="mt-8"><div className="mb-4 flex items-center justify-between gap-3"><h4 className="text-lg font-semibold">Review history</h4><span className="text-xs text-slate-500">{reviews.length} recorded reviews</span></div>
          {reviews.map((review) => <article key={review.id} className="mb-4 rounded-2xl border border-white/10 bg-gradient-to-br from-[#142038] to-[#101a2c] p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold text-cyan-400">{review.market} · {review.timeframe} · {review.date}</p><h4 className="mt-2 text-lg font-bold">{review.prediction} prediction</h4></div><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${review.outcome === "Correct" ? "bg-emerald-400/10 text-emerald-400" : review.outcome === "Partially Correct" ? "bg-amber-400/10 text-amber-300" : "bg-red-400/10 text-red-400"}`}>{review.outcome}</span></div><div className="mt-5 space-y-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Actual market movement</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{review.actualMovement}</p></div><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Why it worked or failed</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{review.reason}</p></div><div className="rounded-xl border border-cyan-400/15 bg-cyan-400/5 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">Key learning</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{review.lesson}</p></div></div></article>)}
          {reviews.length === 0 && <p className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-slate-400">Your learning journal starts here. Record your first prediction after the market closes.</p>}
        </div>
        <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4"><p className="text-sm font-semibold text-amber-300">Your data in this version</p><p className="mt-2 text-xs leading-6 text-slate-400">Reviews are saved in this browser. They are not yet shared with other TraderCollab users.</p></div>
      </div>
    );
  }

  // COMMUNITY
  if (section === "Community") {
    const filteredPosts = communityPosts.filter((post) => {
      const matchesMarket = communityFilter === "All" || post.market === communityFilter;
      const searchText = `${post.title} ${post.market} ${post.content} ${post.author}`.toLowerCase();
      return matchesMarket && searchText.includes(communitySearch.toLowerCase());
    });

    return (
      <div className="rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-5 shadow-2xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">TraderCollab Network</p>
            <h3 className="mt-2 text-2xl font-bold">Trader Community</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Share market observations, ask questions and learn through discussions with other traders.</p>
          </div>
          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-300">Community feed</span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-sky-400/20 bg-sky-400/5 p-4"><p className="text-sm text-slate-400">Community posts</p><p className="mt-2 text-2xl font-bold text-sky-300">{communityPosts.length}</p></div>
          <div className="rounded-xl border border-pink-400/20 bg-pink-400/5 p-4"><p className="text-sm text-slate-400">Total likes</p><p className="mt-2 text-2xl font-bold text-pink-300">{communityPosts.reduce((sum, post) => sum + post.likes, 0)}</p></div>
          <div className="rounded-xl border border-indigo-400/20 bg-indigo-400/5 p-4"><p className="text-sm text-slate-400">Comments</p><p className="mt-2 text-2xl font-bold text-indigo-300">{communityPosts.reduce((sum, post) => sum + post.comments.length, 0)}</p></div>
        </div>

        <form onSubmit={createCommunityPost} className="mt-6 space-y-4 rounded-2xl border border-sky-400/20 bg-gradient-to-br from-[#14223a] to-[#101a2c] p-5">
          <div><h4 className="text-lg font-semibold">Create a community post</h4><p className="mt-1 text-sm text-slate-400">Share an observation, question or market idea.</p></div>
          <input required maxLength={120} value={communityTitle} onChange={(e) => setCommunityTitle(e.target.value)} placeholder="Give your post a title..." className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white outline-none focus:border-sky-400" />
          <select value={communityMarket} onChange={(e) => setCommunityMarket(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white">{instruments.map((item) => <option key={item}>{item}</option>)}</select>
          <textarea required minLength={5} rows={5} value={communityContent} onChange={(e) => setCommunityContent(e.target.value)} placeholder="What would you like to discuss with the community?" className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white outline-none focus:border-sky-400" />
          <div>
            <label className="mb-2 block text-sm text-slate-300">Attach a chart screenshot (optional)</label>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => handleImage(e, setCommunityImage, setCommunityImageLoading, setCommunityImageError)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-sm text-slate-300" />
            <p className="mt-2 text-xs text-slate-500">PNG, JPG or WebP. Maximum file size: 5 MB.</p>
            {communityImageLoading && <p className="mt-2 text-sm text-cyan-400">Processing image...</p>}
            {communityImageError && <p className="mt-2 text-sm text-red-400">{communityImageError}</p>}
            {communityImage && <div className="mt-4"><img src={communityImage} alt="Community attachment preview" className="max-h-80 w-full rounded-xl border border-white/10 object-contain" /><button type="button" onClick={() => setCommunityImage("")} className="mt-2 text-sm text-red-400">Remove image</button></div>}
          </div>
          <button type="submit" disabled={communityImageLoading} className="rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-6 py-3 font-bold text-[#06101f] disabled:opacity-50">Publish community post</button>
        </form>

        <div className="mt-7 grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px]">
          <input value={communitySearch} onChange={(e) => setCommunitySearch(e.target.value)} placeholder="Search community posts..." className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white outline-none focus:border-sky-400" />
          <select value={communityFilter} onChange={(e) => setCommunityFilter(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#091221] p-3.5 text-white"><option>All</option>{instruments.map((item) => <option key={item}>{item}</option>)}</select>
        </div>

        <div className="mt-6 space-y-5">
          {filteredPosts.map((post) => (
            <article key={post.id} className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#142038] to-[#101a2c] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-sm font-semibold text-cyan-300">{post.author}</p><p className="mt-1 text-xs text-slate-500">{post.date} · {post.market}</p></div>
                <button onClick={() => onDeleteCommunity(post.id)} className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-400/10">Delete post</button>
              </div>
              <h4 className="mt-4 text-xl font-bold text-white">{post.title}</h4>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-300">{post.content}</p>
              {post.image && <img src={post.image} alt="Community chart" className="mt-5 max-h-[480px] w-full rounded-xl border border-white/10 bg-[#080d19] object-contain" />}
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                <button onClick={() => onLikeCommunity(post.id)} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${post.liked ? "border-pink-400/40 bg-pink-400/10 text-pink-300" : "border-white/10 text-slate-300"}`}>{post.liked ? "♥ Liked" : "♡ Like"} · {post.likes}</button>
                <span className="text-xs text-slate-500">{post.comments.length} comments</span>
              </div>
              <div className="mt-5 rounded-xl border border-white/5 bg-[#0b1424] p-4">
                <h5 className="font-semibold text-slate-200">Comments</h5>
                {post.comments.map((comment) => <div key={comment.id} className="mt-3 rounded-lg bg-white/[0.03] p-3"><div className="flex justify-between gap-2"><p className="text-sm font-semibold text-cyan-300">{comment.name}</p><span className="text-xs text-slate-600">{comment.date}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{comment.text}</p></div>)}
                {post.comments.length === 0 && <p className="mt-3 text-sm text-slate-500">No comments yet. Start the conversation.</p>}
                <form onSubmit={(event) => submitCommunityComment(event, post.id)} className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input value={communityComments[post.id] || ""} onChange={(e) => setCommunityComments((previous) => ({ ...previous, [post.id]: e.target.value }))} placeholder="Write a comment..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#091221] px-3 py-3 text-sm text-white" />
                  <button type="submit" className="rounded-xl bg-sky-400 px-5 py-3 text-sm font-bold text-[#06101f]">Comment</button>
                </form>
              </div>
            </article>
          ))}
          {filteredPosts.length === 0 && <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center"><div className="text-4xl">🤝</div><h4 className="mt-4 font-semibold text-white">No community posts found</h4><p className="mt-2 text-sm text-slate-400">Publish the first post or try another search.</p></div>}
        </div>

        <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4"><p className="text-sm font-semibold text-amber-300">Community prototype notice</p><p className="mt-2 text-xs leading-6 text-slate-400">Posts, likes and comments are stored in this browser only. They are not yet visible to other traders. Online accounts and shared community features will be added in a later stage.</p></div>
      </div>
    );
  }

  return <div className="rounded-2xl border border-white/[0.07] bg-[#101a2c]/90 p-6"><h3 className="text-xl font-semibold">{section}</h3></div>;
}

// MAIN APPLICATION
export default function Home() {
  const [active, setActive] = useState("Dashboard");
  const handleLogout = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  window.location.href = "/login";
};
  const [discussions, setDiscussions] = useState<Discussion[]>(initialDiscussions);

  const [selectedDiscussionId, setSelectedDiscussionId] =
    useState<string | null>(null);
  const [debates, setDebates] = useState<Debate[]>([]);
  const [reviews, setReviews] = useState<MarketReview[]>([]);
  const [researchPosts, setResearchPosts] = useState<ResearchPost[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [storageLoaded, setStorageLoaded] = useState(false);

  useEffect(() => {
  async function loadData() {
    try {
      const savedDebates = localStorage.getItem(DEBATE_STORAGE_KEY);
      const savedReviews = localStorage.getItem(REVIEW_STORAGE_KEY);
      const savedResearch = localStorage.getItem(RESEARCH_STORAGE_KEY);
      const savedCommunity = localStorage.getItem(COMMUNITY_STORAGE_KEY);
      const savedJoinedIds = localStorage.getItem(JOINED_STORAGE_KEY);

      if (savedJoinedIds) {
        const parsed = JSON.parse(savedJoinedIds);
        if (Array.isArray(parsed)) setJoinedIds(parsed);
      }

      if (savedDebates) {
        const parsed = JSON.parse(savedDebates);
        if (Array.isArray(parsed)) setDebates(parsed);
      }

      if (savedReviews) {
        const parsed = JSON.parse(savedReviews);
        if (Array.isArray(parsed)) setReviews(parsed);
      }

      if (savedResearch) {
        const parsed = JSON.parse(savedResearch);
        if (Array.isArray(parsed)) setResearchPosts(parsed);
      }

      if (savedCommunity) {
        const parsed = JSON.parse(savedCommunity);
        if (Array.isArray(parsed)) setCommunityPosts(parsed);
      }

      const { data, error } = await supabase
        .from("discussions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      const loadedDiscussions: Discussion[] = (data || []).map((row) => ({
        id: row.id,
        title: row.title,
        market: row.instrument,
        timeframe: row.timeframe ?? "",
        type: row.direction ?? "Bullish",
        analysis: row.description ?? "",
        entry: row.entry ?? "",
        stopLoss: row.stop_loss ?? "",
        target: row.target ?? "",
        chartImage: row.chart_image ?? undefined,
        people: 1,
      }));

      setDiscussions(loadedDiscussions);

    } catch (error) {
      console.error("Unable to load data:", error);
      alert("Unable to load discussions. Please refresh the page.");
    } finally {
      setStorageLoaded(true);
    }
  }

  loadData();
}, []);

  useEffect(() => {
    if (!storageLoaded) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(discussions));
      localStorage.setItem(DEBATE_STORAGE_KEY, JSON.stringify(debates));
      localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(reviews));
      localStorage.setItem(RESEARCH_STORAGE_KEY, JSON.stringify(researchPosts));
      localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(communityPosts));
      localStorage.setItem(JOINED_STORAGE_KEY, JSON.stringify(joinedIds));
    } catch (error) {
      console.error("Unable to save data:", error);
      alert("Browser storage is full. Try removing some large chart images.");
    }
  }, [discussions, debates, reviews, researchPosts, communityPosts, joinedIds, storageLoaded]);

  async function addDiscussion(item: Discussion) {
  const { data: { user }, error: userError } =
    await supabase.auth.getUser();

  if (userError || !user) {
    alert("Please sign in to publish a discussion.");
    return;
  }

  const { error } = await supabase.from("discussions").insert({
    id: item.id,
    user_id: user.id,
    title: item.title,
    instrument: item.market,
    description: item.analysis,
    direction: item.type,
    timeframe: item.timeframe,
    entry: item.entry,
    stop_loss: item.stopLoss,
    target: item.target,
    chart_image: item.chartImage ?? null,
  });

  if (error) {
    alert("Could not publish discussion: " + error.message);
    return;
  }

  setDiscussions((previous) => [item, ...previous]);
}

  function joinDiscussion(id: string) {
    
    if (joinedIds.includes(id)) return;

    setJoinedIds((previous) => previous.includes(id) ? previous : [...previous, id]);
    setDiscussions((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, people: item.people + 1 } : item
      )
    );
  }
  function leaveDiscussion(id: string) {
  setJoinedIds((previous) =>
    previous.filter((joinedId) => joinedId !== id)
  );

  setDiscussions((previous) =>
    previous.map((item) =>
      item.id === id
        ? { ...item, people: Math.max(0, item.people - 1) }
        : item
    )
  );
}

  function addDebate(item: Debate) {
    setDebates((previous) => [item, ...previous]);
  }

  function voteOnDebate(id: number, vote: "Bullish" | "Bearish") {
    setDebates((previous) =>
      previous.map((debate) => {
        if (debate.id !== id || debate.myVote === vote) return debate;

        let bullVotes = debate.bullVotes;
        let bearVotes = debate.bearVotes;

        if (debate.myVote === "Bullish") bullVotes = Math.max(0, bullVotes - 1);
        if (debate.myVote === "Bearish") bearVotes = Math.max(0, bearVotes - 1);

        if (vote === "Bullish") bullVotes += 1;
        if (vote === "Bearish") bearVotes += 1;

        return { ...debate, bullVotes, bearVotes, myVote: vote };
      })
    );
  }

  function addMarketReview(item: MarketReview) {
    setReviews((previous) => [item, ...previous]);
  }

  function addResearchPost(item: ResearchPost) {
    setResearchPosts((previous) => [item, ...previous]);
  }

  function likeResearchPost(id: number) {
    setResearchPosts((previous) =>
      previous.map((post) => {
        if (post.id !== id) return post;
        const liked = !post.liked;
        return { ...post, liked, likes: Math.max(0, post.likes + (liked ? 1 : -1)) };
      })
    );
  }

  function bookmarkResearchPost(id: number) {
    setResearchPosts((previous) =>
      previous.map((post) =>
        post.id === id ? { ...post, bookmarked: !post.bookmarked } : post
      )
    );
  }

  function commentOnResearchPost(id: number, comment: ResearchComment) {
    setResearchPosts((previous) =>
      previous.map((post) =>
        post.id === id ? { ...post, comments: [...post.comments, comment] } : post
      )
    );
  }

  function addCommunityPost(item: CommunityPost) {
    setCommunityPosts((previous) => [item, ...previous]);
  }

  function likeCommunityPost(id: number) {
    setCommunityPosts((previous) =>
      previous.map((post) => {
        if (post.id !== id) return post;
        const liked = !post.liked;
        return { ...post, liked, likes: Math.max(0, post.likes + (liked ? 1 : -1)) };
      })
    );
  }

  function commentOnCommunityPost(id: number, comment: CommunityComment) {
    setCommunityPosts((previous) =>
      previous.map((post) =>
        post.id === id ? { ...post, comments: [...post.comments, comment] } : post
      )
    );
  }

  function deleteCommunityPost(id: number) {
    if (!window.confirm("Are you sure you want to delete this post?")) return;
    setCommunityPosts((previous) => previous.filter((post) => post.id !== id));
  }

  return (
    <main className="min-h-screen bg-[#080d19] text-slate-100 md:flex">
      <aside className="w-full border-b border-white/10 bg-[#0d1526] p-6 shadow-2xl md:sticky md:top-0 md:min-h-screen md:w-72 md:border-b-0 md:border-r md:px-5 md:py-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 text-lg font-black text-slate-950">T</div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">Trader<span className="text-sky-400">Collab</span></h1>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Trader intelligence network</p>
          </div>
        </div>

        <p className="mt-2 text-xs tracking-wide text-slate-400">Think. Challenge. Validate.</p>
        <p className="mb-3 mt-10 text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Workspace</p>

        <nav className="space-y-2">
          {menu.map((item, index) => (
            <button key={item} onClick={() => setActive(item)} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-sm transition-all ${active === item ? "border border-sky-400/20 bg-gradient-to-r from-sky-400/15 to-indigo-400/10 font-semibold text-sky-300" : "border border-transparent text-slate-400 hover:bg-white/5 hover:text-white"}`}>
              <span>{["▦", "◈", "⚖", "⌕", "◷", "♧"][index]}</span>
              {item}
            </button>
          ))}
        </nav>
                <button
          onClick={handleLogout}
          className="mt-6 w-full rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-left text-sm font-semibold text-red-300 transition hover:bg-red-500/20"
        >
          Logout
        </button>

        <div className="mt-12 rounded-2xl border border-sky-400/15 bg-gradient-to-br from-sky-400/10 to-transparent p-4">
          <p className="text-sm font-semibold">Our philosophy</p>
          <p className="mt-2 text-xs leading-5 text-slate-400">Don't just find people who agree with you. Find people who challenge your thinking.</p>
        </div>
      </aside>

      <section className="min-w-0 flex-1 bg-[radial-gradient(ellipse_at_top_right,_rgba(56,189,248,0.09),_transparent_34%)] p-5 md:px-9 md:py-8 lg:px-12">
        <header className="mb-8 rounded-2xl border border-white/5 bg-[#0d1526]/70 px-6 py-6 shadow-xl backdrop-blur">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-sky-300"><span className="h-2 w-2 rounded-full bg-emerald-400" />Trader workspace</div>
          <h2 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">{active}</h2>
          <p className="mt-2 text-sm text-slate-400">Research together. Challenge assumptions. Learn from the market.</p>
        </header>

        <SectionContent
          section={active}
          discussions={discussions}
          debates={debates}
          reviews={reviews}
          researchPosts={researchPosts}
          communityPosts={communityPosts}
          selectedDiscussionId={selectedDiscussionId}
          joinedIds={joinedIds}
          onSelectDiscussion={setSelectedDiscussionId}
          onCreate={addDiscussion}
          onJoin={joinDiscussion}
          onLeave={leaveDiscussion}
          onNavigateToDiscussion={() => setActive("Chart Discussions")}
          onCreateDebate={addDebate}
          onVote={voteOnDebate}
          onCreateReview={addMarketReview}
          onCreateResearch={addResearchPost}
          onLikeResearch={likeResearchPost}
          onBookmarkResearch={bookmarkResearchPost}
          onCommentResearch={commentOnResearchPost}
          onCreateCommunity={addCommunityPost}
          onLikeCommunity={likeCommunityPost}
          onCommentCommunity={commentOnCommunityPost}
          onDeleteCommunity={deleteCommunityPost}
        />

        <footer className="mt-10 border-t border-white/10 pt-5 text-xs text-slate-500">
          TraderCollab · Collaborative market research and learning
          <span className="float-right">Demo version</span>
        </footer>
      </section>
    </main>
  );
}
