import React, { useState, useEffect, useRef } from "react";
import { 
  Database, 
  Send, 
  Sparkles, 
  Terminal, 
  Table as TableIcon, 
  BarChart3, 
  Copy, 
  Check, 
  AlertTriangle
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";

interface Message {
  role: "user" | "assistant";
  content: string;
  sql?: string;
  explanation?: string;
  chart_type?: string;
  x_column?: string;
  y_column?: string;
  columns?: string[];
  data?: any[];
  error?: string;
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

const highlightSQL = (sql: string) => {
  const keywords = [
    "SELECT", "FROM", "WHERE", "JOIN", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN",
    "ON", "GROUP BY", "ORDER BY", "AND", "OR", "LIMIT", "AS", "IN", "COUNT", "SUM", "AVG", "MIN", "MAX"
  ];
  let highlighted = sql;
  keywords.forEach(keyword => {
    const regex = new RegExp(`\\b${keyword}\\b`, 'g');
    highlighted = highlighted.replace(regex, `<span class="text-indigo-400 font-semibold">${keyword}</span>`);
  });
  return <code dangerouslySetInnerHTML={{ __html: highlighted }} />;
};

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! Ask me any question about the company database, and I will generate the SQL query, execute it safely, and visualize the results! Try asking: 'Show departments by budget' or 'List top 5 earners and their departments'."
    }
  ]);
  const [schemaText, setSchemaText] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [activeTabs, setActiveTabs] = useState<{ [key: number]: "table" | "chart" }>({});
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch schema details on load
    fetch("http://127.0.0.1:8000/api/schema")
      .then((res) => res.json())
      .then((data) => setSchemaText(data.schema || ""))
      .catch((err) => console.error("Error loading schema:", err));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    const userMessage: Message = { role: "user", content: prompt };
    setMessages((prev) => [...prev, userMessage]);
    const currentPrompt = prompt;
    setPrompt("");
    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: currentPrompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Something went wrong.");
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: `I've generated and executed the query for: "${currentPrompt}"`,
        sql: data.sql,
        explanation: data.explanation,
        chart_type: data.chart_type,
        x_column: data.x_column,
        y_column: data.y_column,
        columns: data.columns,
        data: data.data,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      // Default to chart if a chart type is recommended
      if (data.chart_type && data.chart_type !== "none") {
        setActiveTabs(prev => ({ ...prev, [messages.length + 1]: "chart" }));
      } else {
        setActiveTabs(prev => ({ ...prev, [messages.length + 1]: "table" }));
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error while processing your request.",
          error: err.message,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const renderChart = (msg: Message) => {
    if (!msg.data || msg.data.length === 0 || !msg.x_column || !msg.y_column) return null;

    const chartData = msg.data.map((row) => ({
      ...row,
      // Parse Y column as float if possible
      [msg.y_column!]: parseFloat(row[msg.y_column!]) || row[msg.y_column!],
    }));

    if (msg.chart_type === "bar") {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey={msg.x_column} stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", color: "#f8fafc" }} />
            <Legend />
            <Bar dataKey={msg.y_column} fill="#3b82f6" radius={[4, 4, 0, 0]}>
              {chartData.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      );
    }

    if (msg.chart_type === "line") {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey={msg.x_column} stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", color: "#f8fafc" }} />
            <Legend />
            <Line type="monotone" dataKey={msg.y_column} stroke="#3b82f6" strokeWidth={2} activeDot={{ r: 8 }} />
          </LineChart>
        </ResponsiveContainer>
      );
    }

    if (msg.chart_type === "pie") {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
              outerRadius={80}
              fill="#8884d8"
              dataKey={msg.y_column}
              nameKey={msg.x_column}
            >
              {chartData.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", color: "#f8fafc" }} />
          </PieChart>
        </ResponsiveContainer>
      );
    }

    return <p className="text-slate-400 text-sm italic">No visual chart suitable for this data.</p>;
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar: Schema Visualizer */}
      <div className="w-80 border-r border-slate-800 bg-slate-900/50 flex flex-col">
        <div className="p-4 border-b border-slate-800 flex items-center gap-2">
          <Database className="w-5 h-5 text-blue-500" />
          <h1 className="font-semibold text-lg">Database Schema</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {schemaText ? (
            schemaText.split("\n\n").map((tableStr, idx) => {
              const lines = tableStr.split("\n");
              const tableName = lines[0].replace("Table: ", "");
              const columns = lines[1].replace("Columns: ", "").split(", ");
              const relations = lines[2] ? lines[2].replace("Relations: ", "").split(", ") : [];

              return (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-lg p-3 shadow-sm">
                  <h3 className="font-semibold text-blue-400 mb-2 border-b border-slate-800 pb-1">{tableName}</h3>
                  <ul className="space-y-1 text-xs">
                    {columns.map((col, cIdx) => (
                      <li key={cIdx} className="flex justify-between text-slate-300">
                        <span>{col.split(" ")[0]}</span>
                        <span className="text-slate-500 italic">{col.split(" ").slice(1).join(" ")}</span>
                      </li>
                    ))}
                  </ul>
                  {relations.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-800/50 text-[10px] text-slate-500">
                      <span className="font-medium text-slate-400">Relations:</span>
                      <ul className="list-disc pl-3 mt-1 space-y-0.5">
                        {relations.map((rel, rIdx) => (
                          <li key={rIdx}>{rel}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <p className="text-sm text-slate-500 italic">Connecting to database schema...</p>
          )}
        </div>
      </div>

      {/* Main Chat/Visualization Panel */}
      <div className="flex-1 flex flex-col">
        {/* Top Header */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/30">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-500" />
            <h2 className="font-semibold text-base">NL-to-SQL Dynamic Analyst</h2>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            Connected to company.db
          </div>
        </header>

        {/* Message Log */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex gap-4 ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.role !== "user" && (
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-4 h-4 text-blue-400" />
                </div>
              )}
              <div
                className={`max-w-3xl rounded-xl px-4 py-3 shadow-md space-y-3 ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white rounded-tr-none"
                    : "bg-slate-900 border border-slate-800 rounded-tl-none"
                }`}
              >
                <p className="text-sm leading-relaxed">{msg.content}</p>

                {/* Database Query & Results */}
                {msg.sql && (
                  <div className="mt-3 space-y-4 pt-3 border-t border-slate-800">
                    {/* SQL Panel */}
                    <div className="rounded-lg overflow-hidden bg-slate-950 border border-slate-800">
                      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 text-xs text-slate-400 border-b border-slate-800">
                        <span className="flex items-center gap-1">
                          <Terminal className="w-3.5 h-3.5 text-blue-400" /> Generated SQL
                        </span>
                        <button
                          onClick={() => copyToClipboard(msg.sql!, index)}
                          className="hover:text-white transition flex items-center gap-1"
                        >
                          {copiedIndex === index ? (
                            <Check className="w-3 h-3 text-green-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          {copiedIndex === index ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <pre className="p-3 text-xs text-slate-200 overflow-x-auto whitespace-pre-wrap font-mono">
                        {highlightSQL(msg.sql)}
                      </pre>
                    </div>

                    {/* Explanation */}
                    {msg.explanation && (
                      <p className="text-xs text-slate-400 leading-relaxed italic">
                        <strong>Explanation:</strong> {msg.explanation}
                      </p>
                    )}

                    {/* Tabs switcher for Table / Chart */}
                    {msg.data && msg.data.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex border-b border-slate-800">
                          <button
                            onClick={() => setActiveTabs(prev => ({ ...prev, [index]: "table" }))}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border-b-2 transition ${
                              (activeTabs[index] || "table") === "table"
                                ? "border-blue-500 text-blue-400"
                                : "border-transparent text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            <TableIcon className="w-3.5 h-3.5" /> Table View
                          </button>
                          {msg.chart_type && msg.chart_type !== "none" && (
                            <button
                              onClick={() => setActiveTabs(prev => ({ ...prev, [index]: "chart" }))}
                              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border-b-2 transition ${
                                activeTabs[index] === "chart"
                                  ? "border-blue-500 text-blue-400"
                                  : "border-transparent text-slate-400 hover:text-slate-200"
                              }`}
                            >
                              <BarChart3 className="w-3.5 h-3.5" /> Chart View
                            </button>
                          )}
                        </div>

                        {/* Tab Content */}
                        {(activeTabs[index] || "table") === "table" ? (
                          <div className="overflow-x-auto max-h-60 rounded-lg border border-slate-800 bg-slate-950">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                                  {msg.columns?.map((col, cIdx) => (
                                    <th key={cIdx} className="px-4 py-2">{col}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800">
                                {msg.data.map((row, rIdx) => (
                                  <tr key={rIdx} className="hover:bg-slate-900/50">
                                    {msg.columns?.map((col, cIdx) => (
                                      <td key={cIdx} className="px-4 py-2 text-slate-300 font-mono">
                                        {row[col] !== null ? String(row[col]) : <span className="text-slate-600">NULL</span>}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-center">
                            {renderChart(msg)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Error Banner */}
                {msg.error && (
                  <div className="mt-3 flex gap-2 p-3 bg-red-950/40 border border-red-900/50 rounded-lg text-xs text-red-400">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <div>
                      <span className="font-semibold block mb-0.5">Execution Failed</span>
                      {msg.error}
                    </div>
                  </div>
                )}
              </div>
              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 text-white font-semibold text-xs">
                  U
                </div>
              )}
            </div>
          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex gap-4 justify-start">
              <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0 animate-pulse">
                <Sparkles className="w-4 h-4 text-blue-400" />
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 rounded-tl-none shadow-md flex items-center gap-2 text-xs text-slate-400">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "0ms" }}></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "150ms" }}></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "300ms" }}></span>
                </div>
                Generating SQL and querying DB...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/20">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask a question (e.g. 'What is the budget of departments in SF?')"
              className="w-full bg-slate-900 border border-slate-850 hover:border-slate-700 focus:border-blue-500 rounded-xl py-3.5 pl-4 pr-12 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/30 transition text-slate-200 placeholder-slate-500 shadow-inner"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="absolute right-2 px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-lg transition-all flex items-center gap-1 font-medium text-xs shadow-md"
            >
              <span>Analyze</span>
              <Send className="w-3 h-3" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
