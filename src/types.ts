export interface AnalysisResult {
  verdict: 'Legitimate' | 'Phishing' | 'Suspicious';
  confidence: number; // 0 to 1
  scoreBreakdown: {
    visualAesthetic: number; // 0 to 10
    brandingConsistency: number; // 0 to 10
    textUrgency: number; // 0 to 10
    urlAuthenticity: number; // 0 to 10
  };
  anomalies: {
    type: 'Branding' | 'Layout' | 'Textual' | 'Technical';
    description: string;
    severity: 'High' | 'Medium' | 'Low';
    locationHints?: string; // e.g. "top menu", "footer"
  }[];
  extractedText: string;
  recommendations: string[];
  summary: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  imageUrl: string;
  result: AnalysisResult;
}
