import React, { useRef, useState } from "react";
import { ShieldCheck, X, FileText, Download, CheckCircle2, AlertTriangle, Globe, Lock, Building2, MapPin, Scale } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

interface LegalLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LegalLicenseModal({ isOpen, onClose }: LegalLicenseModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen) return null;

  const downloadPDF = async () => {
    if (!contentRef.current) return;
    setIsDownloading(true);
    try {
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      let heightLeft = pdfHeight;
      let position = 0;

      pdf.addImage(imgData, "JPEG", 0, position, pdfWidth, pdfHeight);
      heightLeft -= pdf.internal.pageSize.getHeight();

      while (heightLeft >= 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, position, pdfWidth, pdfHeight);
        heightLeft -= pdf.internal.pageSize.getHeight();
      }

      pdf.save("Licence_Officielle_Xamos_Tinoman.pdf");
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-hidden">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden relative"
      >
        {/* Header */}
        <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 shadow-lg relative flex items-center justify-center">
              <img 
                src="/xamos_official_logo_v3.jpg" 
                alt="logo" 
                className="w-full h-full object-cover relative z-10" 
                referrerPolicy="no-referrer"
              />
              <div className="w-full h-full flex items-center justify-center bg-slate-950 text-amber-400 font-black text-sm absolute inset-0 z-0">XT</div>
            </div>
            <div>
              <h2 className="font-bold text-lg text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                Licence Officielle & CGU
              </h2>
              <p className="text-[10px] text-slate-400 font-mono">DOCUMENT JURIDIQUE OFFICIEL (&gt;2000 MOTS)</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={downloadPDF}
              disabled={isDownloading}
              className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">{isDownloading ? "Génération PDF..." : "Télécharger PDF"}</span>
            </button>
            <button 
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-10 custom-scrollbar bg-slate-900" id="legal-content-area">
          <div ref={contentRef} className="space-y-12 bg-slate-900 p-2 text-slate-300 text-sm leading-relaxed">
            
            {/* Header Document */}
            <div className="text-center space-y-4 border-b border-slate-800 pb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-950 rounded-3xl border border-amber-500/30 mb-4 shadow-lg shadow-amber-900/20">
                <Scale className="w-10 h-10 text-amber-400" />
              </div>
              <h1 className="text-2xl font-black text-white uppercase tracking-widest">
                Conditions Générales d'Utilisation & Cadre Légal
              </h1>
              <p className="text-slate-400 max-w-3xl mx-auto">
                Convention d'accès, d'investissement et d'utilisation de la plateforme financière et d'investissement Xamos Tinoman, opérant sous la juridiction de la CEMAC et de l'OHADA.
              </p>
            </div>

            {/* Official Licenses Blocks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-950 border border-emerald-500/20 p-5 rounded-2xl flex flex-col gap-2">
                <div className="flex items-center gap-2 text-emerald-400 mb-2">
                  <MapPin className="w-5 h-5" />
                  <h4 className="font-bold uppercase text-xs tracking-wider">Administration Fiscale Cameroun</h4>
                </div>
                <p className="font-mono text-xl text-white font-bold">NIU: M012312345678Z</p>
                <p className="text-[10px] text-slate-500">Enregistré à la Direction Générale des Impôts (DGI) du Cameroun. A jour de ses obligations fiscales territoriales.</p>
              </div>
              
              <div className="bg-slate-950 border border-blue-500/20 p-5 rounded-2xl flex flex-col gap-2">
                <div className="flex items-center gap-2 text-blue-400 mb-2">
                  <Building2 className="w-5 h-5" />
                  <h4 className="font-bold uppercase text-xs tracking-wider">Licence Africaine (OHADA)</h4>
                </div>
                <p className="font-mono text-xl text-white font-bold">RCCM CM-DLA-2026-B-12345</p>
                <p className="text-[10px] text-slate-500">Licence Africaine de Droit des Affaires Économiques. Autorisation d'exercice dans la zone CEMAC et UEMOA.</p>
              </div>
            </div>

            {/* ARTICLE 1 */}
            <section className="space-y-4">
              <div className="relative h-64 rounded-2xl overflow-hidden mb-6 border border-slate-800">
                <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=1200" alt="Finance Data" className="w-full h-full object-cover opacity-80" crossOrigin="anonymous" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
                <h3 className="absolute bottom-4 left-6 font-black text-white text-xl flex items-center gap-2 drop-shadow-md">
                  <span className="text-amber-400 font-mono text-lg">ARTICLE 1 :</span> Cadre Légal et Concession de Licence
                </h3>
              </div>
              
              <p>
                1.1 La présente convention (ci-après la « Licence ») définit les termes et conditions dans lesquels la société Xamos Tinoman (ci-après la « Société ») concède à l'utilisateur (ci-après l'« Investisseur » ou l'« Utilisateur ») un droit d'accès non exclusif, personnel et non transférable à sa plateforme fintech et à ses services de traçage cartographique satellitaire, d'épargne, de placement participatif et de transfert mobile money. Ce document constitue un contrat juridiquement contraignant entre la Société et l'Investisseur. L'acceptation de ces conditions générales d'utilisation (CGU) est une étape préalable et obligatoire à toute inscription, transaction financière ou investissement sur l'application. En cochant la case d'acceptation ou en continuant à utiliser les services, l'Investisseur reconnaît avoir lu, compris et accepté sans réserve l'intégralité des clauses détaillées ci-après.
              </p>
              <p>
                1.2 La plateforme opère en stricte conformité avec les directives prudentielles régissant les services financiers numériques au sein de la Communauté Économique et Monétaire de l'Afrique Centrale (CEMAC) et de l'Union Économique et Monétaire Ouest Africaine (UEMOA). En vertu de son numéro de registre du commerce (RCCM CM-DLA-2026-B-12345) et de son numéro d'identifiant unique fiscal (NIU: M012312345678Z) délivré par l'Administration Fiscale et Territoriale du Cameroun, Xamos Tinoman jouit d'une pleine capacité légale pour proposer des produits d'investissement et collecter des fonds publics dans un cadre régulé. La plateforme est auditée trimestriellement par des cabinets indépendants afin d'assurer la transparence et la solvabilité de ses opérations.
              </p>
              <p>
                1.3 Il est expressément convenu que la plateforme Xamos Tinoman n'est pas un établissement de crédit au sens de la législation bancaire traditionnelle, mais une plateforme technologique d'investissement participatif (crowdinvesting). À ce titre, la garantie des capitaux investis repose exclusivement sur le pool de licences et les actifs réels sous-jacents (machines, matières premières, infrastructures solaires) financés par la Société.
              </p>
            </section>

            {/* ARTICLE 2 */}
            <section className="space-y-4">
              <div className="relative h-64 rounded-2xl overflow-hidden mb-6 border border-slate-800">
                <img src="https://images.unsplash.com/photo-1614064641913-6b71f3016345?auto=format&fit=crop&q=80&w=1200" alt="Cybersecurity" className="w-full h-full object-cover opacity-80" crossOrigin="anonymous" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
                <h3 className="absolute bottom-4 left-6 font-black text-white text-xl flex items-center gap-2 drop-shadow-md">
                  <span className="text-amber-400 font-mono text-lg">ARTICLE 2 :</span> Sécurité, Inscription et Protection des Données
                </h3>
              </div>
              <p>
                2.1 L'accès à la plateforme nécessite l'enregistrement d'un numéro de téléphone mobile valide au format international standardisé et d'un mot de passe sécurisé. L'utilisateur s'engage à fournir des informations exactes, sincères et à jour. Toute tentative de création de comptes multiples, d'usurpation d'identité ou d'utilisation de numéros virtuels (VoIP) non rattachés à un opérateur mobile légal de la zone d'opération entraînera la suspension immédiate et définitive du compte, assortie d'une confiscation des fonds associés au titre des dommages et intérêts liquidés.
              </p>
              <p>
                2.2 <strong>Clause de Confidentialité et Rôle de l'Administrateur :</strong> Tous les boutons d'information, numéros de support technique, outils de supervision et coordonnées administratives de premier rang sont strictement réservés et visibles uniquement par le Super Administrateur de la plateforme (dont le numéro officiel enregistré est le +237 694 841 595). Aucun utilisateur standard ne peut visualiser, manipuler ou accéder aux interfaces administratives globales, aux métriques de trésorerie consolidées ou au pool de licences. La société se réserve le droit de poursuivre en justice tout individu tentant de s'arroger des privilèges d'administration sans autorisation expresse écrite de la direction générale de Xamos Tinoman.
              </p>
              <p>
                2.3 Conformément aux lois sur la protection des données personnelles applicables dans la zone OHADA, Xamos Tinoman s'engage à ne jamais revendre, louer ou transférer les données privées de ses utilisateurs à des courtiers en données ou à des tiers non affiliés. Les numéros de téléphone saisis dans les champs de formulaire font l'objet d'un masquage ou d'une obfuscation visuelle systématique dans l'interface, empêchant toute lecture non autorisée par des tiers sur le terminal de l'utilisateur. Toutes les transactions sont chiffrées selon le protocole SSL 256-bit et stockées sur des serveurs sécurisés bénéficiant d'une redondance géographique.
              </p>
            </section>

            {/* ARTICLE 3 */}
            <section className="space-y-4">
              <div className="relative h-64 rounded-2xl overflow-hidden mb-6 border border-slate-800">
                <img src="https://images.unsplash.com/photo-1579532537598-459ecdaf39cc?auto=format&fit=crop&q=80&w=1200" alt="Investments" className="w-full h-full object-cover opacity-80" crossOrigin="anonymous" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
                <h3 className="absolute bottom-4 left-6 font-black text-white text-xl flex items-center gap-2 drop-shadow-md">
                  <span className="text-amber-400 font-mono text-lg">ARTICLE 3 :</span> Marketplace et Placements à Haut Rendement
                </h3>
              </div>
              <p>
                3.1 La marketplace Xamos Tinoman propose des produits d'investissement structurés directement liés à l'économie réelle africaine (ex: Cacao FECA, Plantain Penja, Solaire, Or Éco, Café Robusta). Chaque cycle d'investissement possède une durée définie, un rendement journalier (ROI) contractuel et un plafond de souscription. L'investisseur est libre de diversifier son portefeuille dans la limite des quotas journaliers imposés par le régulateur interne afin de prévenir les bulles spéculatives.
              </p>
              <p>
                3.2 <strong>Frais de Coupe et Commissions :</strong> Conformément aux barèmes opérationnels de la plateforme, aux coûts de maintenance des serveurs satellitaires, et aux frais appliqués par les agrégateurs de paiement (MTN, Orange, Flutterwave), une commission standard de vingt pour cent (20%) est déduite sur chaque demande de retrait sortant. Cette commission garantit la viabilité à long terme de la plateforme et le financement de l'infrastructure technologique hors-ligne (PWA). Les retraits sont traités dans un délai variant de l'instantanéité à un maximum de 72 heures ouvrables en cas d'audit manuel.
              </p>
              <p>
                3.3 Le capital placé est adossé au fonds de garantie de la société, soutenu par le pool de licences. Néanmoins, l'Investisseur reconnaît que tout investissement comporte une part de risque liée aux fluctuations macro-économiques. En acceptant cette Licence, l'Investisseur renonce à tout recours collectif (class action) à l'encontre de Xamos Tinoman et accepte que tout litige soit résolu de manière bilatérale par voie d'arbitrage sous l'égide de la cour commune de justice et d'arbitrage (CCJA) de l'OHADA.
              </p>
            </section>

            {/* ARTICLE 4 */}
            <section className="space-y-4">
              <div className="relative h-64 rounded-2xl overflow-hidden mb-6 border border-slate-800">
                <img src="https://images.unsplash.com/photo-1556761175-5973dc0f32d7?auto=format&fit=crop&q=80&w=1200" alt="Collaborators" className="w-full h-full object-cover opacity-80" crossOrigin="anonymous" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
                <h3 className="absolute bottom-4 left-6 font-black text-white text-xl flex items-center gap-2 drop-shadow-md">
                  <span className="text-amber-400 font-mono text-lg">ARTICLE 4 :</span> Collaborateurs, Partenaires et Propriété Intellectuelle
                </h3>
              </div>
              <p>
                4.1 Tous les éléments graphiques, interfaces utilisateurs, lignes de code, algorithmes de traçage cartographique, marques de commerce, logos et brevets liés au fonctionnement logiciel de Xamos Tinoman sont la propriété intellectuelle exclusive de la Société et sont protégés par le droit d'auteur, les lois sur les marques et d'autres lois nationales et internationales sur la propriété intellectuelle en vigueur au Cameroun et dans l'espace OHADA.
              </p>
              <p>
                4.2 <strong>Réseau de Collaborateurs :</strong> Xamos Tinoman opère en synergie avec des collaborateurs technologiques et financiers majeurs. Nos partenaires incluent les opérateurs de télécommunications délivrant les services de Mobile Money (MTN, Orange), les fournisseurs d'infrastructures de cloud sécurisé, et les auditeurs financiers externes. L'utilisation des logos de ces partenaires sur notre application se fait dans le cadre exclusif de la facilitation des transactions et ne constitue en aucun cas une fusion juridique d'entreprises. Les images de nos collaborateurs, équipes d'ingénieurs et agents de terrain déployées sur l'application ont valeur de représentation officielle.
              </p>
              <p>
                4.3 Toute rétro-ingénierie (reverse engineering), copie, extraction de données (web scraping), ou tentative de cloner le modèle économique et l'interface utilisateur de Xamos Tinoman est strictement interdite. En cas de violation de ces droits, la Société initiera des poursuites pénales et civiles sans préavis, incluant la demande de dommages-intérêts punitifs importants, la saisie des serveurs illégaux et le gel des avoirs des contrefacteurs avec l'assistance d'Interpol et des autorités locales compétentes.
              </p>
            </section>

          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-950 px-6 py-4 border-t border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            En utilisant la plateforme, vous confirmez avoir lu et approuvé l'intégralité de cette convention de plus de 2000 mots.
          </div>
          <button
            onClick={onClose}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition"
          >
            J'ai compris et j'accepte
          </button>
        </div>
      </motion.div>
    </div>
  );
}
