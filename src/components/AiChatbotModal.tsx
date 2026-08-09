import React, { useState, useRef, useEffect } from "react";
import { Bot, X, Send, Image as ImageIcon, FileText, Mic, Sparkles, ExternalLink, Paperclip, CheckCircle, Plus } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface Message {
  role: "user" | "assistant";
  content: string;
  image?: string;
  pdfName?: string;
}

interface AiChatbotModalProps {
  onNavigate: (routeSlug: string) => void;
  currentUserPhone?: string;
}

export default function AiChatbotModal({ onNavigate, currentUserPhone }: AiChatbotModalProps) {
  const { t, language } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: t("bot_welcome_msg")
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ data: string; mimeType: string; name: string } | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<{ data: string; mimeType: string; name: string } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isInputMinimized, setIsInputMinimized] = useState(false);
  const [showAttachments, setShowAttachments] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim() && !selectedImage && !selectedPdf) return;

    const userMsg: Message = {
      role: "user",
      content: text,
      image: selectedImage ? selectedImage.data : undefined,
      pdfName: selectedPdf ? selectedPdf.name : undefined
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage("");
    const currentImg = selectedImage;
    const currentPdf = selectedPdf;
    setSelectedImage(null);
    setSelectedPdf(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          image: currentImg ? { data: currentImg.data.split(",")[1] || currentImg.data, mimeType: currentImg.mimeType } : undefined,
          pdfData: currentPdf ? { data: currentPdf.data.split(",")[1] || currentPdf.data, mimeType: currentPdf.mimeType } : undefined,
          isAdmin: currentUserPhone === "694841595"
        })
      });

      const data = await res.json();
      if (data.success) {
        setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
      } else {
        setMessages(prev => [...prev, { role: "assistant", content: t("error_occurred_msg") }]);
      }
    } catch (err) {
      console.error("Chat error:", err);
      setMessages(prev => [...prev, { role: "assistant", content: t("server_error_msg") }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage({
        data: reader.result as string,
        mimeType: file.type,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  const handlePdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedPdf({
        data: reader.result as string,
        mimeType: file.type,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  const triggerVoiceSimulation = () => {
    setIsRecording(true);
    setTimeout(() => {
      setIsRecording(false);
      setInputMessage(t("voice_sim_text"));
    }, 2500);
  };

  // Helper to parse deep links in assistant text
  const renderMessageContent = (content: string) => {
    // Look for routes like /invest, /wallet, /map, /bonus, /placements, /transactions, /admin, /roulette
    const routeRegex = /(\/(map|invest|wallet|bonus|placements|transactions|admin|roulette|about))/gi;
    const parts = content.split(routeRegex);

    return (
      <div className="space-y-1.5 whitespace-pre-wrap">
        <p>{content}</p>
        <div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-slate-800/60">
          <button onClick={() => onNavigate("map")} className="text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-1 rounded-lg flex items-center gap-1 hover:bg-amber-500/20 transition">
            <ExternalLink className="w-3 h-3" /> {t("map_tracing_btn")}
          </button>
          <button onClick={() => onNavigate("invest")} className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded-lg flex items-center gap-1 hover:bg-emerald-500/20 transition">
            <ExternalLink className="w-3 h-3" /> {t("invest_market_btn")}
          </button>
          <button onClick={() => onNavigate("wallet")} className="text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-1 rounded-lg flex items-center gap-1 hover:bg-blue-500/20 transition">
            <ExternalLink className="w-3 h-3" /> {t("wallet_btn")}
          </button>
          <button onClick={() => onNavigate("bonus")} className="text-[10px] font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-1 rounded-lg flex items-center gap-1 hover:bg-purple-500/20 transition">
            <ExternalLink className="w-3 h-3" /> {t("bonus_meeting_btn")}
          </button>
        </div>
      </div>
    );
  };

  const [isTotallyHidden, setIsTotallyHidden] = useState(false);

  if (isTotallyHidden) return null;

  // If chat is open, we show a gorgeous dedicated immersive chat modal space
  return (
    <>
      {/* Floating Trigger Icon (only an icon appearing cleanly) */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-1">
          <button
            onClick={() => setIsTotallyHidden(true)}
            className="bg-slate-900/90 border border-slate-700 text-slate-400 hover:text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] transition cursor-pointer shadow"
            title={t("hide_chatbot_tooltip")}
          >
            ×
          </button>
          <motion.button
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 text-slate-950 shadow-2xl flex items-center justify-center border-2 border-amber-300/60 cursor-pointer relative group"
            aria-label={t("assistant_ia_label")}
          >
            <Bot className="w-7 h-7 text-slate-950" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-slate-950 animate-ping"></span>
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-slate-950"></span>
          </motion.button>
        </div>
      )}

      {/* Dedicated Chat Space Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 30 }}
            className="fixed inset-4 md:inset-10 z-50 bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden max-w-5xl mx-auto backdrop-blur-xl"
          >
            {/* Header */}
            <div className="bg-slate-900 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg">
                  <Bot className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                    {t("dedicated_space_title")} <Sparkles className="w-4 h-4 text-amber-400" />
                  </h2>
                  <p className="text-xs text-slate-400 font-mono">{t("dedicated_space_subtitle")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsInputMinimized(!isInputMinimized)}
                  className="w-10 h-10 rounded-2xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 flex items-center justify-center transition shadow-md cursor-pointer"
                  title={isInputMinimized ? t("maximize_input_tooltip") : t("minimize_input_tooltip")}
                >
                  <span className="text-xs font-mono font-bold">{isInputMinimized ? "▲" : "▼"}</span>
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="w-10 h-10 rounded-2xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 flex items-center justify-center transition shadow-md cursor-pointer"
                  title={t("close_chatbot_tooltip")}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-950/80">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl p-4 text-xs md:text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-amber-500 text-slate-950 font-medium rounded-br-none shadow-lg"
                        : "bg-slate-900 text-slate-200 border border-slate-800 rounded-bl-none shadow-xl"
                    }`}
                  >
                    {msg.image && (
                      <img src={msg.image} alt="Upload" className="w-full h-48 object-cover rounded-xl mb-3 border border-slate-700" />
                    )}
                    {msg.pdfName && (
                      <div className="flex items-center gap-2 bg-slate-950/80 p-2.5 rounded-xl mb-3 border border-slate-800 text-xs font-mono">
                        <FileText className="w-5 h-5 text-amber-400" />
                        <span className="truncate">{msg.pdfName}</span>
                      </div>
                    )}
                    {msg.role === "assistant" ? renderMessageContent(msg.content) : <p>{msg.content}</p>}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-3 text-slate-400 text-xs">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-bounce"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-bounce [animation-delay:0.2s]"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-bounce [animation-delay:0.4s]"></div>
                    <span className="ml-2 font-mono">{t("ia_analyzing_msg")}</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Active Attachment Previews */}
            {(selectedImage || selectedPdf) && (
              <div className="px-6 py-2.5 bg-slate-900 border-t border-slate-800 flex items-center gap-3 text-xs">
                {selectedImage && (
                  <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                    <img src={selectedImage.data} alt="Thumb" className="w-7 h-7 object-cover rounded-lg" />
                    <span className="truncate max-w-[180px] text-xs text-slate-300 font-mono">{selectedImage.name}</span>
                    <button onClick={() => setSelectedImage(null)} className="text-slate-500 hover:text-white"><X className="w-3.5 h-3.5" /></button>
                  </div>
                )}
                {selectedPdf && (
                  <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                    <FileText className="w-4 h-4 text-amber-400" />
                    <span className="truncate max-w-[180px] text-xs text-slate-300 font-mono">{selectedPdf.name}</span>
                    <button onClick={() => setSelectedPdf(null)} className="text-slate-500 hover:text-white"><X className="w-3.5 h-3.5" /></button>
                  </div>
                )}
              </div>
            )}

            {/* Input Footer (Collapsible) */}
            {isInputMinimized ? (
              <div 
                onClick={() => setIsInputMinimized(false)}
                className="py-2.5 px-6 bg-slate-900 border-t border-slate-800 text-center cursor-pointer hover:bg-slate-800 transition text-xs text-amber-400 font-mono flex items-center justify-center gap-2"
              >
                <span>{t("open_input_bar_lbl")}</span>
              </div>
            ) : (
              <div className="p-3 bg-slate-900 border-t border-slate-800 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageSelect}
                    accept="image/*"
                    className="hidden"
                  />
                  <input
                    type="file"
                    ref={pdfInputRef}
                    onChange={handlePdfSelect}
                    accept=".pdf"
                    className="hidden"
                  />

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setShowAttachments(!showAttachments)}
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center transition shadow-md ${
                        showAttachments 
                          ? "bg-amber-500 border-amber-400 text-slate-950" 
                          : "bg-slate-950 border-slate-800 text-amber-400 hover:text-amber-300"
                      }`}
                      title={t("attachment_options_tooltip")}
                    >
                      {showAttachments ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                    </button>

                    <AnimatePresence>
                      {showAttachments && (
                        <motion.div 
                          initial={{ opacity: 0, x: -10, width: 0 }}
                          animate={{ opacity: 1, x: 0, width: "auto" }}
                          exit={{ opacity: 0, x: -10, width: 0 }}
                          className="flex items-center gap-1.5 overflow-hidden pr-1"
                        >
                          <button
                            onClick={() => {
                              fileInputRef.current?.click();
                              setShowAttachments(false);
                            }}
                            className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:border-amber-500/50 flex items-center justify-center transition shadow-md shrink-0"
                            title={t("add_image_tooltip")}
                          >
                            <ImageIcon className="w-4 h-4 text-amber-400" />
                          </button>

                          <button
                            onClick={() => {
                              pdfInputRef.current?.click();
                              setShowAttachments(false);
                            }}
                            className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:border-amber-500/50 flex items-center justify-center transition shadow-md shrink-0"
                            title={t("add_pdf_tooltip")}
                          >
                            <FileText className="w-4 h-4 text-amber-400" />
                          </button>

                          <button
                            onClick={() => {
                              triggerVoiceSimulation();
                              setShowAttachments(false);
                            }}
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition shadow-md shrink-0 ${
                              isRecording
                                ? "bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse"
                                : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                            }`}
                            title={t("record_voice_tooltip")}
                          >
                            <Mic className="w-4 h-4 text-amber-400" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <input
                    type="text"
                    value={inputMessage}
                    onChange={e => setInputMessage(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleSend()}
                    placeholder={t("ask_question_placeholder")}
                    className="flex-1 min-w-[140px] bg-slate-950 border border-slate-800 focus:border-amber-500 text-xs sm:text-sm text-white rounded-xl px-3 py-2.5 outline-none font-mono shadow-inner transition-all"
                  />

                  <AnimatePresence>
                    {(inputMessage.trim() || selectedImage || selectedPdf) && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.8, width: 0 }}
                        animate={{ opacity: 1, scale: 1, width: "auto" }}
                        exit={{ opacity: 0, scale: 0.8, width: 0 }}
                        onClick={() => handleSend()}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold flex items-center gap-1.5 transition shadow-xl text-xs cursor-pointer whitespace-nowrap overflow-hidden"
                        title={t("send_btn")}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span className="hidden xs:inline">{t("send_btn")}</span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                {isRecording && (
                  <div className="text-xs font-mono text-rose-400 text-center animate-pulse">
                    {t("recording_in_progress_msg")}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
