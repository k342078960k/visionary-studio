
import React, { useState, useEffect } from 'react';
import { ProcessingState, GenerationResult } from './types';
import { analyzeImage, generateProfessionalImage } from './services/geminiService';
import StepIndicator from './components/StepIndicator';
import ApiKeyManager from './components/ApiKeyManager';

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [showKeyManager, setShowKeyManager] = useState(false);
  const [processing, setProcessing] = useState<ProcessingState>({ step: 'idle' });
  const [isDragging, setIsDragging] = useState(false);
  const [results, setResults] = useState<GenerationResult>({
    originalImage: null,
    generatedImage: null,
    analysis: null,
    copy: null,
    comment: null,
    healingCopy: null
  });

  // 启动时检查是否有保存的 API Key
  useEffect(() => {
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
      setApiKey(savedKey);
    } else {
      setShowKeyManager(true);
    }
  }, []);

  const handleKeyValidated = (key: string) => {
    setApiKey(key);
    setShowKeyManager(false);
  };

  // 处理文件（点击选择或拖拽）
  const processFile = (file: File) => {
    if (!file || !apiKey) return;
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setResults(prev => ({ ...prev, originalImage: base64 }));
      startWorkflow(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  // 拖拽事件处理
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  // 粘贴事件处理（支持 Ctrl+V / Cmd+V）
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      // 只在 idle 状态下处理粘贴
      if (processing.step !== 'idle' || !apiKey) return;
      
      const items = e.clipboardData?.items;
      if (!items) return;
      
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            processFile(file);
            break;
          }
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [processing.step, apiKey]);

  const startWorkflow = async (image: string) => {
    if (!apiKey) return;
    
    try {
      // Step 1: Analyze the original image
      setProcessing({ step: 'analyzing' });
      const analysis = await analyzeImage(image, apiKey);
      setResults(prev => ({ ...prev, analysis }));

      // Step 2: Generate a high-fidelity recreation
      setProcessing({ step: 'generating_image' });
      const generatedImage = await generateProfessionalImage(analysis.fullPrompt, apiKey);
      setResults(prev => ({ ...prev, generatedImage }));

      setProcessing({ step: 'completed' });
    } catch (err: any) {
      console.error("Workflow Error:", err);
      const isPermissionError = err.message?.includes('403') || err.status === 403 || err.message?.toLowerCase().includes('permission');
      
      setProcessing({ 
        step: 'error', 
        error: isPermissionError 
          ? "权限被拒绝 (403)。请确保您已选择一个有效的项目 API 密钥，并已启用计费功能。"
          : err.message || "处理过程中发生意外错误。"
      });
    }
  };

  const reset = () => {
    setProcessing({ step: 'idle' });
    setResults({ originalImage: null, generatedImage: null, analysis: null, copy: null, comment: null, healingCopy: null });
  };

  const handleChangeKey = () => {
    setShowKeyManager(true);
  };

  const handleClearKey = () => {
    localStorage.removeItem('gemini_api_key');
    setApiKey(null);
    setShowKeyManager(true);
    reset();
  };

  // 如果没有 API Key 且需要显示管理器
  if (showKeyManager || !apiKey) {
    return (
      <ApiKeyManager 
        onKeyValidated={handleKeyValidated} 
        savedKey={localStorage.getItem('gemini_api_key')}
      />
    );
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full px-6 py-4 glass-effect mb-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
              <i className="fas fa-wand-magic-sparkles text-xl text-white"></i>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">视觉<span className="gradient-text">创意工作室</span></h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <i className="fas fa-check-circle text-green-400"></i>
              <span>API 已连接</span>
            </div>
            <button 
              onClick={handleChangeKey}
              className="text-slate-400 hover:text-blue-400 transition-colors text-xs font-medium flex items-center gap-2"
            >
              <i className="fas fa-key"></i> 更换密钥
            </button>
            <button 
              onClick={reset}
              className="text-slate-400 hover:text-white transition-colors text-sm font-medium flex items-center gap-2"
            >
              <i className="fas fa-rotate-left"></i> 重新开始
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6">
        {processing.step === 'idle' ? (
          <div className="max-w-2xl mx-auto mt-20 text-center">
            <h2 className="text-5xl font-extrabold mb-6 leading-tight text-white">
              用 AI <span className="gradient-text">重塑现实</span>
            </h2>
            <p className="text-slate-400 text-lg mb-12 max-w-lg mx-auto leading-relaxed">
              上传一张图片，提取其精髓，使用 Gemini 3 Pro 重建为震撼的 2K 高清画质。
            </p>
            
            <label 
              className="group relative block cursor-pointer"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className={`absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl blur transition duration-300 ${isDragging ? 'opacity-75' : 'opacity-25 group-hover:opacity-50'}`}></div>
              <div className={`relative bg-slate-900 border-2 border-dashed rounded-2xl p-12 transition-all group-active:scale-95 ${isDragging ? 'border-blue-400 bg-blue-500/10 scale-105' : 'border-slate-700 hover:border-blue-500'}`}>
                <div className={`w-20 h-20 bg-blue-600/10 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl transition-all ${isDragging ? 'text-blue-400 scale-125' : 'text-blue-500 group-hover:scale-110'}`}>
                  <i className={`fas ${isDragging ? 'fa-cloud-arrow-down' : 'fa-image'}`}></i>
                </div>
                <div className="text-xl font-semibold mb-2 text-white">
                  {isDragging ? '松开即可上传' : '选择参考图片'}
                </div>
                <div className="text-slate-500 text-sm">
                  {isDragging ? '支持 JPG、PNG、GIF、WebP' : '点击选择、拖拽或粘贴图片'}
                </div>
              </div>
              <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
            </label>
          </div>
        ) : (
          <div className="animate-fade-in">
            <StepIndicator status={processing.step} />

            {processing.step === 'error' && (
              <div className="max-w-xl mx-auto p-6 bg-red-900/20 border border-red-500/30 rounded-xl text-center mb-8">
                <i className="fas fa-circle-exclamation text-red-400 text-3xl mb-4"></i>
                <h3 className="text-lg font-bold text-red-400 mb-2">流程中断</h3>
                <p className="text-slate-300 mb-6">{processing.error}</p>
                <div className="flex gap-4 justify-center">
                  <button onClick={handleChangeKey} className="px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg transition-colors text-white font-bold">
                    更换密钥
                  </button>
                  <button onClick={reset} className="px-6 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors text-white">
                    重新开始
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Input & Analysis */}
              <div className="lg:col-span-5 space-y-8">
                <section className="glass-effect rounded-2xl overflow-hidden shadow-xl border border-white/5">
                  <div className="px-6 py-4 border-b border-slate-700/50 flex items-center justify-between">
                    <h3 className="font-bold flex items-center gap-2 text-white">
                      <i className="fas fa-camera text-blue-400"></i> 参考图片
                    </h3>
                  </div>
                  <div className="aspect-[3/4] bg-slate-950 relative overflow-hidden">
                    {results.originalImage ? (
                      <img src={results.originalImage} className="w-full h-full object-cover" alt="原图" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-700">
                        <i className="fas fa-image text-4xl"></i>
                      </div>
                    )}
                  </div>
                </section>

                {results.analysis && (
                  <section className="glass-effect rounded-2xl p-6 space-y-4 shadow-xl border border-white/5">
                    <h3 className="font-bold flex items-center gap-2 border-b border-slate-700/50 pb-3 mb-4 text-white">
                      <i className="fas fa-microscope text-purple-400"></i> AI 解构分析
                    </h3>
                    <div className="space-y-4 text-sm">
                      {[
                        { label: '主体', value: results.analysis.subject, icon: 'fa-user-circle' },
                        { label: '风格', value: results.analysis.style, icon: 'fa-palette' },
                        { label: '构图', value: results.analysis.composition, icon: 'fa-crop-simple' },
                        { label: '技术细节', value: results.analysis.details, icon: 'fa-wand-magic-sparkles' }
                      ].map(item => (
                        <div key={item.label}>
                          <div className="flex items-center gap-2 text-slate-500 mb-1">
                            <i className={`fas ${item.icon} text-[10px]`}></i>
                            <span className="text-[10px] uppercase font-bold tracking-widest">{item.label}</span>
                          </div>
                          <p className="text-slate-300 leading-relaxed bg-slate-900/40 p-3 rounded-lg border border-slate-800/50">
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column: Output */}
              <div className="lg:col-span-7 space-y-8">
                <section className="glass-effect rounded-2xl overflow-hidden shadow-2xl border border-blue-500/10">
                  <div className="px-6 py-4 border-b border-slate-700/50 flex items-center justify-between bg-blue-500/5">
                    <h3 className="font-bold flex items-center gap-2 text-white">
                      <i className="fas fa-sparkles text-blue-400"></i> AI 重建 (2K)
                    </h3>
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span>引擎: <span className="text-white font-bold">Gemini 3 Pro</span></span>
                      <span>分辨率: <span className="text-white font-bold">2K 超清</span></span>
                    </div>
                  </div>
                  
                  <div className="aspect-[9/16] bg-slate-950 relative group">
                    {results.generatedImage ? (
                      <>
                        <img src={results.generatedImage} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" alt="生成图片" />
                        <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <a 
                            href={results.generatedImage} 
                            download="visionary-art.png"
                            className="w-12 h-12 bg-black/60 backdrop-blur-md text-white rounded-full flex items-center justify-center hover:bg-blue-600 transition-all text-lg"
                          >
                            <i className="fas fa-download"></i>
                          </a>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-6">
                        <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center border border-slate-800 animate-pulse">
                          <i className="fas fa-brush text-slate-600 text-2xl"></i>
                        </div>
                        <p className="text-slate-600 text-sm italic">AI 正在创作中...</p>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
