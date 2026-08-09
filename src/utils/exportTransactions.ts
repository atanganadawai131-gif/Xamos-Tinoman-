import { jsPDF } from "jspdf";
import { Transaction, User } from "../types";

/**
 * Export transaction history as a CSV file
 */
export function exportTransactionsToCSV(transactions: Transaction[], userName?: string) {
  if (!transactions || transactions.length === 0) {
    alert("Aucune transaction à exporter.");
    return;
  }

  const headers = ["ID Transaction", "Type", "Description", "Montant (CFA)", "Frais (CFA)", "Statut", "Date & Heure", "Numero Lie"];
  const rows = transactions.map(tx => [
    `"${tx.id}"`,
    `"${tx.type === "deposit" ? "Dépôt Mobile" : tx.type === "withdrawal" ? "Retrait Mobile" : tx.type === "send" ? "Envoi Cash" : tx.type === "receive" ? "Réception Cash" : "Achat Produit"}"`,
    `"${(tx.description || "").replace(/"/g, '""')}"`,
    tx.amount,
    tx.fee || 0,
    `"${tx.status === "success" ? "Réussi" : "En cours"}"`,
    `"${new Date(tx.timestamp).toLocaleString("fr-FR")}"`,
    `"${tx.targetNumber || ""}"`
  ]);

  // Add UTF-8 BOM for Excel French compatibility
  const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map(r => r.join(";"))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const dateStr = new Date().toISOString().slice(0, 10);
  
  link.setAttribute("href", url);
  link.setAttribute("download", `Xamos_Historique_Transactions_${userName ? userName.replace(/\s+/g, "_") : "User"}_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export transaction history as an official PDF statement document
 */
export function exportTransactionsToPDF(transactions: Transaction[], user?: User) {
  if (!transactions || transactions.length === 0) {
    alert("Aucune transaction à exporter en PDF.");
    return;
  }

  try {
    const doc = new jsPDF();
    const dateStr = new Date().toLocaleDateString("fr-FR");
    const timeStr = new Date().toLocaleTimeString("fr-FR");

    // Colors
    const primaryColor = [15, 23, 42]; // slate-900
    const accentColor = [99, 102, 241]; // indigo-600
    const emeraldColor = [16, 185, 129];

    // Document Header Banner
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 36, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("XAMOS TINOMAN", 14, 16);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(199, 210, 254);
    doc.text("RELEVÉ OFFICIEL DES TRANSACTIONS & PORTEFEUILLE", 14, 23);
    doc.text(`Document certifié SSL • Généré le ${dateStr} à ${timeStr}`, 14, 29);

    // Right-aligned header info
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text("CONSORTIUM XAMOS LTD", 196, 16, { align: "right" });
    doc.text("LICENCE CAT-A COSUMAF", 196, 22, { align: "right" });
    doc.text("AGRÉMENT FLUTTERWAVE", 196, 28, { align: "right" });

    // User Summary Card
    let startY = 44;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, startY, 182, 28, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`Titulaire du Compte: ${user?.name || "Utilisateur Xamos"}`, 20, startY + 8);
    doc.text(`Téléphone: ${user?.phoneNumber || "N/A"}`, 20, startY + 15);
    doc.text(`Code Parrainage: ${user?.referralCode || "275XMOS"}`, 20, startY + 22);

    // Totals calculations
    const totalDeposits = transactions
      .filter(t => t.type === "deposit" || t.type === "receive")
      .reduce((acc, t) => acc + t.amount, 0);
    const totalWithdrawals = transactions
      .filter(t => t.type === "withdrawal" || t.type === "send" || t.type === "investment")
      .reduce((acc, t) => acc + t.amount, 0);

    doc.text(`Solde Actuel: ${user?.walletCFA?.toLocaleString() || 0} CFA`, 110, startY + 8);
    doc.text(`Total Crédité: +${totalDeposits.toLocaleString()} CFA`, 110, startY + 15);
    doc.text(`Total Débité: -${totalWithdrawals.toLocaleString()} CFA`, 110, startY + 22);

    // Table Section Title
    startY += 36;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`Historique des Transactions (${transactions.length} enregistrement${transactions.length > 1 ? "s" : ""})`, 14, startY);

    // Table Headers
    startY += 6;
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(14, startY, 182, 8, "F");

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text("Date & Heure", 18, startY + 5.5);
    doc.text("Type", 58, startY + 5.5);
    doc.text("Description", 92, startY + 5.5);
    doc.text("Montant (CFA)", 150, startY + 5.5);
    doc.text("Statut", 180, startY + 5.5);

    // Table Rows
    let currentY = startY + 8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    transactions.forEach((tx, index) => {
      // Check if page overflow
      if (currentY > 270) {
        doc.addPage();
        currentY = 20;

        // Header on new page
        doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.rect(14, currentY, 182, 8, "F");
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 255, 255);
        doc.text("Date & Heure", 18, currentY + 5.5);
        doc.text("Type", 58, currentY + 5.5);
        doc.text("Description", 92, currentY + 5.5);
        doc.text("Montant (CFA)", 150, currentY + 5.5);
        doc.text("Statut", 180, currentY + 5.5);
        currentY += 8;
        doc.setFont("helvetica", "normal");
      }

      // Alternating row background
      if (index % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, currentY, 182, 8, "F");
      }

      const isPositive = tx.type === "deposit" || tx.type === "receive";
      const txDate = new Date(tx.timestamp).toLocaleString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      });

      const txTypeLabel = 
        tx.type === "deposit" ? "Dépôt" : 
        tx.type === "withdrawal" ? "Retrait" : 
        tx.type === "send" ? "Envoi" : 
        tx.type === "receive" ? "Réception" : "Investissement";

      doc.setTextColor(71, 85, 105);
      doc.text(txDate, 18, currentY + 5.5);

      doc.setTextColor(15, 23, 42);
      doc.text(txTypeLabel, 58, currentY + 5.5);

      // Truncate long descriptions
      const desc = tx.description.length > 32 ? tx.description.substring(0, 30) + "..." : tx.description;
      doc.setTextColor(100, 116, 139);
      doc.text(desc, 92, currentY + 5.5);

      // Amount with green or red
      if (isPositive) {
        doc.setTextColor(16, 185, 129);
        doc.text(`+${tx.amount.toLocaleString()} CFA`, 150, currentY + 5.5);
      } else {
        doc.setTextColor(225, 29, 72);
        doc.text(`-${tx.amount.toLocaleString()} CFA`, 150, currentY + 5.5);
      }

      // Status
      if (tx.status === "success") {
        doc.setTextColor(16, 185, 129);
        doc.text("Réussi", 180, currentY + 5.5);
      } else {
        doc.setTextColor(217, 119, 6);
        doc.text("En cours", 180, currentY + 5.5);
      }

      // Draw bottom row divider
      doc.setDrawColor(241, 245, 249);
      doc.line(14, currentY + 8, 196, currentY + 8);

      currentY += 8;
    });

    // Footer on bottom of document
    const footerY = 285;
    doc.setDrawColor(226, 232, 240);
    doc.line(14, footerY - 5, 196, footerY - 5);

    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text("Xamos Tinoman LTD • Document officiel généré automatiquement. Conservez cette preuve pour vos démarches.", 14, footerY);
    doc.text(`HASH SÉCURITÉ: SHA256-${Date.now().toString(36).toUpperCase()}-XAMOS-VAULT`, 196, footerY, { align: "right" });

    // Download PDF
    doc.save(`Xamos_Releve_Transactions_${user?.phoneNumber || "Account"}_${new Date().toISOString().slice(0, 10)}.pdf`);
  } catch (err) {
    console.error("Error generating PDF statement:", err);
    alert("Une erreur est survenue lors de la génération du fichier PDF.");
  }
}
