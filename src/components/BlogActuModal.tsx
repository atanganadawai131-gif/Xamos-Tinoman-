import React, { useState } from "react";
import { X, BookOpen, Clock, Tag, ChevronRight, Share2, Sparkles, Heart } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTranslation } from "../contexts/LanguageContext";

interface BlogArticle {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  readTime: string;
  date: string;
  image: string;
  likes: number;
}

interface BlogActuModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ARTICLES: BlogArticle[] = [
  {
    id: "art-1",
    title: "Le boom de l'or vert : Pourquoi investir dans la filière cacao en CEMAC en 2026",
    category: "Agriculture",
    readTime: "4 min de lecture",
    date: "03 Juillet 2026",
    image: "https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=600&q=80",
    excerpt: "Découvrez comment la numérisation des contrats de placement révolutionne l'investissement dans les fèves de cacao physiques en Afrique Centrale.",
    content: "La filière cacao connaît un essor sans précédent en Afrique Centrale, portée par une demande mondiale en constante augmentation et des réformes structurelles majeures. À travers la plateforme d'investissement Xamos Tinoman, les contrats d'hébergement d'infrastructures physiques permettent désormais aux investisseurs locaux et de la diaspora de participer directement au financement des campagnes cacaoyères.\n\nChaque placement est associé à un lot de production certifié et géré par des coopératives locales partenaires en zone CEMAC. Grâce à la transparence des contrats à puce décentralisés, les investisseurs bénéficient d'un retour sur investissement stable tout en soutenant l'économie agricole de proximité.\n\nLes experts prévoient une croissance soutenue de la valeur marchande du cacao pour les cinq prochaines années, faisant de cette culture de rente une véritable valeur refuge pour l'épargne locale.",
    likes: 124
  },
  {
    id: "art-2",
    title: "Énergie Solaire au Cameroun : Les opportunités de l'hébergement d'infrastructures",
    category: "Solaire",
    readTime: "5 min de lecture",
    date: "28 Juin 2026",
    image: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=600&q=80",
    excerpt: "L'énergie propre est l'avenir. Xamos déploie des kits de panneaux solaires autonomes financés de manière participative.",
    content: "Le déficit énergétique en milieu rural en Afrique subsaharienne représente à la fois un défi majeur et une opportunité d'investissement unique. Le modèle de co-investissement solaire initié par Xamos Tinoman permet de financer le déploiement d'antennes et de micro-centrales solaires dans les zones déconnectées du réseau traditionnel.\n\nEn achetant des parts d'infrastructures solaires, vous participez directement au financement de panneaux photovoltaïques et de batteries de stockage industrielles de haute performance. Ces installations revendent l'énergie produite aux communautés locales et aux infrastructures de télécommunication sous forme de micro-abonnements.\n\nCe modèle d'économie circulaire garantit des rendements réguliers et prévisibles tout en accélérant la transition écologique et le désenclavement numérique des villages d'Afrique Centrale.",
    likes: 98
  },
  {
    id: "art-3",
    title: "Sécurité Financière & COSUMAF : Comprendre la conformité des placements en ligne",
    category: "Réglementation",
    readTime: "3 min de lecture",
    date: "15 Juin 2026",
    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
    excerpt: "Guide complet sur la sécurisation des dépôts mobiles money et les garanties d'actifs de la plateforme Xamos.",
    content: "La confiance est la clé de voûte de tout écosystème d'investissement en ligne. Opérant en parfaite conformité avec la réglementation financière locale et soutenu par des intégrations de passerelles de paiement de premier ordre comme Flutterwave, Xamos Tinoman met un point d'honneur à sécuriser chaque franc CFA déposé.\n\nLes fonds collectés sont systématiquement garantis par des actifs physiques réels (stocks de cacao physiques certifiés en entrepôts, parcs d'équipements solaires opérationnels, titres miniers). De plus, l'application applique un protocole d'authentification robuste et de non-divulgation des données sensibles pour préserver l'anonymat et le capital de ses utilisateurs.\n\nEn tant que membre, vos gains quotidiens sont capitalisés en temps réel et peuvent être retirés instantanément vers votre portefeuille Mobile Money (MTN MoMo ou Orange Money) sans frais cachés.",
    likes: 156
  }
];

export default function BlogActuModal({ isOpen, onClose }: BlogActuModalProps) {
  const [selectedArticle, setSelectedArticle] = useState<BlogArticle | null>(null);
  const [likedArticles, setLikedArticles] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { language } = useTranslation();

  const getCategoryName = (cat: string, lang: string) => {
    if (lang === "en") {
      if (cat === "Agriculture") return "Agriculture";
      if (cat === "Solaire") return "Solar";
      if (cat === "Réglementation") return "Regulation";
    }
    return cat;
  };

  const getReadTime = (time: string, lang: string) => {
    if (lang === "en") {
      return time.replace("min de lecture", "min read");
    }
    return time;
  };

  const getArticleTitle = (id: string, lang: string, fallback: string) => {
    if (lang === "en") {
      if (id === "art-1") return "The Green Gold Boom: Why invest in cocoa in CEMAC in 2026";
      if (id === "art-2") return "Solar Energy in Cameroon: Opportunities in Infrastructure Hosting";
      if (id === "art-3") return "Financial Security & COSUMAF: Understanding compliance in online placements";
    }
    return fallback;
  };

  const getArticleExcerpt = (id: string, lang: string, fallback: string) => {
    if (lang === "en") {
      if (id === "art-1") return "Discover how the digitalization of placement contracts is revolutionizing investment in physical cocoa beans in Central Africa.";
      if (id === "art-2") return "Clean energy is the future. Xamos deploys autonomous solar panel kits funded participatively.";
      if (id === "art-3") return "Comprehensive guide on securing mobile money deposits and asset guarantees on the Xamos platform.";
    }
    return fallback;
  };

  const getArticleContent = (id: string, lang: string, fallback: string) => {
    if (lang === "en") {
      if (id === "art-1") return "The cocoa sector is experiencing unprecedented growth in Central Africa, driven by rising global demand and major structural reforms. Through the Xamos Tinoman investment platform, physical infrastructure hosting contracts now allow local and diaspora investors to participate directly in financing cocoa campaigns.\n\nEach placement is associated with a certified production batch managed by partner local cooperatives in the CEMAC zone. Thanks to the transparency of decentralized smart contracts, investors benefit from a stable return on investment while supporting the local agricultural economy.\n\nExperts predict sustained growth in cocoa market value over the next five years, making this cash crop a true safe haven for local savings.";
      if (id === "art-2") return "Energy deficits in rural sub-Saharan Africa represent both a major challenge and a unique investment opportunity. The solar co-investment model initiated by Xamos Tinoman makes it possible to finance the deployment of autonomous solar antennas and micro-stations in areas disconnected from the traditional grid.\n\nBy purchasing solar infrastructure shares, you participate directly in financing solar photovoltaic panels and high-performance industrial storage batteries. These installations sell the energy produced to local communities and telecommunications infrastructure in the form of micro-subscriptions.\n\nThis circular economy model guarantees regular, predictable returns while accelerating the green transition and the digital development of rural Central African villages.";
      if (id === "art-3") return "Trust is the cornerstone of any online investment ecosystem. Operating in full compliance with local financial regulations and supported by top-tier payment gateway integrations like Flutterwave, Xamos Tinoman prioritizes the security of every single CFA Franc deposited.\n\nCollected funds are systematically guaranteed by real physical assets (certified physical cocoa stocks in warehouses, operational solar equipment fleets, mining titles). Additionally, the application applies robust authentication protocols and non-disclosure of sensitive data to preserve the anonymity and capital of its users.\n\nAs a member, your daily earnings are capitalized in real-time and can be withdrawn instantly to your Mobile Money wallet (MTN MoMo or Orange Money) without hidden fees.";
    }
    return fallback;
  };

  const toggleLike = (id: string) => {
    if (likedArticles.includes(id)) {
      setLikedArticles(likedArticles.filter(artId => artId !== id));
    } else {
      setLikedArticles([...likedArticles, id]);
    }
  };

  const copyShareLink = (art: BlogArticle) => {
    const text = language === "en"
      ? `Discover this article on Xamos Tinoman: "${getArticleTitle(art.id, language, art.title)}" \nRead exclusive agricultural and solar investment news in Central Africa!`
      : `Découvrez cet article sur Xamos Tinoman : "${art.title}" \nLisez des actus exclusives sur les investissements agricoles et solaires en Afrique Centrale !`;
    navigator.clipboard.writeText(text);
    setCopiedId(art.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (selectedArticle) {
                setSelectedArticle(null);
              } else {
                onClose();
              }
            }}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-white border border-slate-200/80 rounded-3xl w-full max-w-3xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col z-10"
            id="blog_modal_shell"
          >
            {/* Modal Header */}
            <header className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <div className="flex items-center gap-2.5">
                {selectedArticle ? (
                  <button
                    onClick={() => setSelectedArticle(null)}
                    className="text-xs text-indigo-600 hover:underline font-bold mr-2 flex items-center gap-1 cursor-pointer"
                  >
                    {language === "en" ? "← Back to Blog" : "← Retour au Blog"}
                  </button>
                ) : (
                  <>
                    <BookOpen className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h2 className="font-display font-bold text-slate-900 text-sm md:text-base">
                        {language === "en" ? "Xamos Blog & News" : "Xamos Blog & Actualités"}
                      </h2>
                      <p className="text-[10px] text-slate-500">
                        {language === "en" ? "Decryptions, agricultural and solar trends in CEMAC" : "Décryptages, tendances agricoles et solaires en zone CEMAC"}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
                id="blog_close_btn"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto flex-grow space-y-6">
              {!selectedArticle ? (
                /* Articles List */
                <div className="space-y-6">
                  <div className="bg-indigo-50/60 border border-indigo-100/60 rounded-2xl p-4 flex gap-3.5 items-center">
                    <Sparkles className="w-5 h-5 text-indigo-600 shrink-0" />
                    <p className="text-[11px] text-indigo-950 leading-relaxed">
                      {language === "en"
                        ? "Stay informed of the latest trends in cocoa markets, solar energy innovations in Cameroon and regulatory charters governed by the Xamos administration."
                        : "Restez informé des dernières tendances des marchés du cacao, des innovations d'énergie solaire au Cameroun et des chartes réglementaires régies par l'administration Xamos."}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {ARTICLES.map((art) => {
                      const isLiked = likedArticles.includes(art.id);
                      return (
                        <div
                          key={art.id}
                          className="bg-slate-50 border border-slate-200/60 hover:border-slate-300 rounded-2xl overflow-hidden flex flex-col h-full transition group"
                        >
                          <div className="h-40 w-full overflow-hidden relative shrink-0 bg-slate-100">
                            <img
                              src={art.image}
                              alt={getArticleTitle(art.id, language, art.title)}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&auto=format&fit=crop&q=80";
                              }}
                            />
                            <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-indigo-600 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs uppercase tracking-wider">
                              {getCategoryName(art.category, language)}
                            </span>
                          </div>

                          <div className="p-4 flex flex-col flex-grow space-y-2">
                            <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono">
                              <span>{art.date}</span>
                              <span>•</span>
                              <span>{getReadTime(art.readTime, language)}</span>
                            </div>

                            <h3 className="font-display font-bold text-slate-900 text-xs md:text-sm line-clamp-2 leading-snug">
                              {getArticleTitle(art.id, language, art.title)}
                            </h3>

                            <p className="text-[11px] text-slate-500 line-clamp-3 leading-relaxed flex-grow">
                              {getArticleExcerpt(art.id, language, art.excerpt)}
                            </p>

                            <div className="pt-3 border-t border-slate-200/50 flex justify-between items-center shrink-0">
                              <div className="flex items-center gap-3">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleLike(art.id);
                                  }}
                                  className={`flex items-center gap-1 text-[10px] font-mono font-bold transition cursor-pointer ${
                                    isLiked ? "text-rose-500" : "text-slate-400 hover:text-slate-600"
                                  }`}
                                >
                                  <Heart className={`w-3.5 h-3.5 ${isLiked ? "fill-current" : ""}`} />
                                  <span>{art.likes + (isLiked ? 1 : 0)}</span>
                                </button>

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    copyShareLink(art);
                                  }}
                                  className="flex items-center gap-1 text-[10px] font-mono font-bold text-slate-400 hover:text-slate-600 transition cursor-pointer"
                                  title={language === "en" ? "Share article" : "Partager l'article"}
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                  <span>{copiedId === art.id ? (language === "en" ? "Copied!" : "Copié !") : (language === "en" ? "Share" : "Partager")}</span>
                                </button>
                              </div>

                              <button
                                onClick={() => setSelectedArticle(art)}
                                className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-0.5 transition cursor-pointer"
                              >
                                <span>{language === "en" ? "Read" : "Lire"}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Full Article Detail View */
                <article className="space-y-4 animate-fade-in" id="full_article_view">
                  <div className="h-56 md:h-72 w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 relative shadow-sm">
                    <img
                      src={selectedArticle.image}
                      alt={getArticleTitle(selectedArticle.id, language, selectedArticle.title)}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80";
                      }}
                    />
                    <span className="absolute bottom-4 left-4 bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest shadow-md">
                      {getCategoryName(selectedArticle.category, language)}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] text-slate-500 font-mono">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {getReadTime(selectedArticle.readTime, language)}
                    </span>
                    <span>•</span>
                    <span>{language === "en" ? "Published date:" : "Date de publication :"} {selectedArticle.date}</span>
                  </div>

                  <h1 className="font-display font-extrabold text-slate-900 text-base md:text-xl leading-tight">
                    {getArticleTitle(selectedArticle.id, language, selectedArticle.title)}
                  </h1>

                  <div className="text-slate-600 text-xs md:text-sm leading-relaxed whitespace-pre-line space-y-4 font-sans border-t border-slate-100 pt-4">
                    {getArticleContent(selectedArticle.id, language, selectedArticle.content)}
                  </div>

                  <div className="border-t border-slate-100 pt-5 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => toggleLike(selectedArticle.id)}
                        className={`flex items-center gap-1.5 py-1.5 px-3 rounded-xl border transition text-xs font-mono font-bold cursor-pointer ${
                          likedArticles.includes(selectedArticle.id)
                            ? "bg-rose-50 border-rose-100 text-rose-500"
                            : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${likedArticles.includes(selectedArticle.id) ? "fill-current" : ""}`} />
                        <span>{language === "en" ? "Like" : "Aimer"} • {selectedArticle.likes + (likedArticles.includes(selectedArticle.id) ? 1 : 0)}</span>
                      </button>

                      <button
                        onClick={() => copyShareLink(selectedArticle)}
                        className="flex items-center gap-1.5 py-1.5 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-700 transition text-xs font-mono font-bold cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>{copiedId === selectedArticle.id ? (language === "en" ? "Link copied!" : "Lien copié !") : (language === "en" ? "Share article" : "Partager l'article")}</span>
                      </button>
                    </div>

                    <button
                      onClick={() => setSelectedArticle(null)}
                      className="text-xs text-slate-500 hover:text-slate-700 font-bold"
                    >
                      {language === "en" ? "Back to Blog" : "Retour au Blog"}
                    </button>
                  </div>
                </article>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
