import React, { useState, useCallback, useEffect } from 'react';
import { FileUpload } from './components/FileUpload';
import { Dashboard } from './components/Dashboard';
import { Header } from './components/Header';
import { Loader } from './components/Loader';
import { ChatPanel } from './components/ChatPanel';
import { generateDashboardConfiguration, generateKpiSuggestions } from './services/geminiService';
import type { DashboardConfig, DataRow, ChatMessage, KpiSuggestion } from './types';
import { GoogleGenAI, Chat } from '@google/genai';
import { ErrorIcon, SparklesIcon } from './components/icons';

declare var Papa: any;
declare var XLSX: any;

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [rawData, setRawData] = useState<DataRow[]>([]);
  const [csvData, setCsvData] = useState<string>('');
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfig | null>(null);
  const [kpiSuggestions, setKpiSuggestions] = useState<KpiSuggestion[] | null>(null);
  
  const [chat, setChat] = useState<Chat | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);

  const handleFileUpload = useCallback(async (file: File) => {
    setIsLoading(true);
    setLoadingMessage('Parsing your data file...');
    setError(null);
    setDashboardConfig(null);
    setKpiSuggestions(null);
    setRawData([]);
    setCsvData('');
    setChat(null);
    setChatMessages([]);

    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const fileContent = event.target?.result;
          if (!fileContent) {
            throw new Error('File content is empty.');
          }

          let data: DataRow[];
          let csvString: string;

          if (file.name.endsWith('.csv')) {
            const parsedResult = Papa.parse(fileContent as string, { header: true, skipEmptyLines: true });
            data = parsedResult.data;
            csvString = fileContent as string;
          } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
            const workbook = XLSX.read(fileContent, { type: 'binary' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            data = XLSX.utils.sheet_to_json(worksheet);
            csvString = XLSX.utils.sheet_to_csv(worksheet);
          } else {
            throw new Error('Unsupported file type. Please upload a CSV or Excel file.');
          }
          
          if(data.length === 0) {
            throw new Error("No data found in the file.");
          }

          setRawData(data);
          setCsvData(csvString);

          setLoadingMessage('AI is analyzing your data to build a dashboard...');
          const config = await generateDashboardConfiguration(csvString);
          setDashboardConfig(config);

          setLoadingMessage('Generating KPI suggestions...');
          const kpis = await generateKpiSuggestions(csvString);
          setKpiSuggestions(kpis);

        } catch (e: any) {
          console.error("Error processing file:", e);
          setError(`Error processing file: ${e.message}`);
        } finally {
           setIsLoading(false);
           setLoadingMessage('');
        }
      };

      reader.onerror = () => {
        setError('Failed to read the file.');
        setIsLoading(false);
      };
      
      if (file.name.endsWith('.csv')) {
        reader.readAsText(file);
      } else {
        reader.readAsBinaryString(file);
      }

    } catch (e: any) {
      console.error("Error initiating file read:", e);
      setError(`An unexpected error occurred: ${e.message}`);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (csvData && !chat) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        const newChat = ai.chats.create({
          model: 'gemini-2.5-flash',
          history: [
            { role: 'user', parts: [{ text: `You are a data analyst assistant. The user has uploaded the following dataset in CSV format. Use this data to answer their questions concisely. Dataset:\n\n${csvData}` }] },
            { role: 'model', parts: [{ text: "Understood. I have the dataset's context. I'm ready to answer questions." }] }
          ]
        });
        setChat(newChat);
      } catch (e) {
        console.error("Failed to initialize chat:", e);
        setError("Could not start the AI chat assistant.");
      }
    }
  }, [csvData, chat]);

  const handleSendMessage = async (message: string) => {
    if (!chat) return;

    setIsChatLoading(true);
    const userMessage: ChatMessage = { role: 'user', text: message };
    setChatMessages(prev => [...prev, userMessage]);
    
    try {
      let responseText = '';
      const response = await chat.sendMessageStream({ message });
      for await (const chunk of response) {
        responseText += chunk.text;
        setChatMessages(prev => {
            const lastMessage = prev[prev.length - 1];
            if (lastMessage.role === 'model') {
                const newMessages = [...prev];
                newMessages[newMessages.length - 1] = { ...lastMessage, text: responseText };
                return newMessages;
            } else {
                return [...prev, { role: 'model', text: responseText }];
            }
        });
      }
    } catch (e: any) {
      console.error("Chat error:", e);
      setChatMessages(prev => [...prev, { role: 'model', text: `Sorry, I encountered an error: ${e.message}` }]);
    } finally {
      setIsChatLoading(false);
    }
  };


  return (
    <div className="min-h-screen flex flex-col font-sans text-text-primary bg-panel">
      <Header />
      <main className="flex-grow grid grid-cols-1 lg:grid-cols-4 xl:grid-cols-5 gap-x-8">
        <aside className="lg:col-span-1 xl:col-span-1 bg-surface p-6 lg:h-[calc(100vh-68px)] lg:sticky top-[68px]">
          <div className="h-full flex flex-col">
            <FileUpload onFileUpload={handleFileUpload} disabled={isLoading} />
            {dashboardConfig && chat && (
               <ChatPanel 
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                isLoading={isChatLoading}
              />
            )}
          </div>
        </aside>
        
        <div className="lg:col-span-3 xl:col-span-4 p-6 md:p-8">
          {isLoading && <Loader message={loadingMessage} />}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center shadow-subtle" role="alert">
              <ErrorIcon className="w-6 h-6 mr-3 text-red-500"/>
              <span className="font-medium">{error}</span>
            </div>
          )}
          
          {!isLoading && !error && !dashboardConfig && (
            <div className="flex flex-col items-center justify-center h-full min-h-[calc(100vh-200px)] bg-surface rounded-2xl shadow-subtle text-center p-8 border border-border-color">
              <div className="text-primary p-5 rounded-full bg-blue-50 border-8 border-blue-100 mb-6">
                <SparklesIcon className="w-16 h-16"/>
              </div>
              <h2 className="text-3xl font-bold text-text-primary mb-2">Welcome to Your AI Analyst</h2>
              <p className="text-text-secondary max-w-lg">
                Simply upload your CSV or Excel file. I'll automatically analyze the data, generate an interactive dashboard, and provide key insights to help you make smarter decisions.
              </p>
            </div>
          )}

          {dashboardConfig && (
            <Dashboard 
              config={dashboardConfig}
              data={rawData}
              kpis={kpiSuggestions}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;