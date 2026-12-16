"use client";

import type { AppUser, Couple, Entry } from "@/types/database";
import { useState } from "react";
import {
  PDFDownloadLink,
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";
import { Download } from "lucide-react";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "#E17055",
  },
  entry: {
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  entryTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  entryMeta: {
    fontSize: 10,
    color: "#888",
    marginBottom: 6,
  },
  entryContent: {
    fontSize: 12,
    lineHeight: 1.5,
    marginBottom: 4,
  },
  entryMood: {
    fontSize: 10,
    color: "#E17055",
    marginBottom: 4,
  },
  image: {
    width: "100%",
    maxHeight: 200,
    objectFit: "cover",
    marginTop: 6,
    borderRadius: 4,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: "center",
    fontSize: 8,
    color: "#999",
  },
});

export function ExportPDF({
  entries,
  couple,
  user,
}: {
  entries: Entry[];
  couple: Couple;
  user: AppUser;
}) {
  const [loading, setLoading] = useState(false);

  const MyDocument = () => (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>💕 Our Diary</Text>
        <Text
          style={{
            textAlign: "center",
            fontSize: 12,
            marginBottom: 20,
            color: "#666",
          }}
        >
          {couple?.user_1_callsign || "Partner"} &amp;{" "}
          {couple?.user_2_callsign || "Partner"}
        </Text>
        <Text
          style={{
            textAlign: "center",
            fontSize: 10,
            marginBottom: 30,
            color: "#999",
          }}
        >
          {new Date().toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </Text>

        {entries.map((entry, idx) => (
          <View key={idx} style={styles.entry}>
            <Text style={styles.entryTitle}>{entry.title}</Text>
            <Text style={styles.entryMeta}>
              {new Date(entry.created_at).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
              {" by "}
              {entry.user_id === couple?.user_1
                ? couple?.user_1_callsign || "Partner"
                : couple?.user_2_callsign || "Partner"}
            </Text>
            <Text style={styles.entryMood}>Mood: {entry.mood || "❤️"}</Text>
            <Text style={styles.entryContent}>{entry.content}</Text>
            {entry.image_urls && entry.image_urls.length > 0 && (
              <Image src={entry.image_urls[0]} style={styles.image} />
            )}
          </View>
        ))}

        <Text style={styles.footer}>
          Generated from Our Diary • {new Date().toLocaleDateString()}
        </Text>
      </Page>
    </Document>
  );

  return (
    <PDFDownloadLink
      document={<MyDocument />}
      fileName={`our-diary-${new Date().toISOString().split("T")[0]}.pdf`}
    >
      {({ loading: pdfLoading }) => (
        <button
          disabled={loading || pdfLoading || entries.length === 0}
          className="w-full py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {pdfLoading ? "Generating PDF..." : "Export to PDF"}
        </button>
      )}
    </PDFDownloadLink>
  );
}
