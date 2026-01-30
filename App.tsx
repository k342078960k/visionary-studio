
import React, { useState, useEffect } from 'react';
import { ProcessingState, GenerationResult } from './types';
import { analyzeImage, generateProfessionalImage, generateViralCopy, generateComment, generateHealingCopy } from './services/geminiService';
import StepIndicator from './components/StepIndicator';
import ApiKeyManager from './components/ApiKeyManager';

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [showKeyManager, setShowKeyManager] = useState(false);
  const [processing, setProcessing] = useState<ProcessingState>({ step: 'idle' });
  const [isDragging, setIsDragging] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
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

      // Step 3: Write viral marketing copy
      setProcessing({ step: 'writing_copy' });
      const [copy, comment, healingCopy] = await Promise.all([
        generateViralCopy(analysis.fullPrompt, analysis, apiKey),
        generateComment(analysis, apiKey),
        generateHealingCopy(analysis, apiKey)
      ]);
      setResults(prev => ({ ...prev, copy, comment, healingCopy }));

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

  // 复制到剪贴板（兼容各种浏览器）
  const copyToClipboard = async (text: string, field: string) => {
    try {
      // 优先使用现代 API
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback: 创建临时文本区域
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
          document.execCommand('copy');
        } finally {
          document.body.removeChild(textArea);
        }
      }
      
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error('复制失败:', err);
      // 最后的备选：提示用户手动复制
      alert('自动复制失败，请手动选择文字复制');
    }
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
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2">
                    <div className="aspect-[9/16] bg-slate-950 relative group">
                      {results.generatedImage ? (
                        <>
                          <img src={results.generatedImage} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" alt="生成图片" />
                          <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <a 
                              href={results.generatedImage} 
                              download="visionary-art.png"
                              className="w-10 h-10 bg-black/60 backdrop-blur-md text-white rounded-full flex items-center justify-center hover:bg-blue-600 transition-all"
                            >
                              <i className="fas fa-download"></i>
                            </a>
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-6">
                          <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center border border-slate-800 animate-pulse">
                            <i className="fas fa-brush text-slate-600 text-xl"></i>
                          </div>
                          <p className="text-slate-600 text-sm italic">引擎待命中，等待提示词...</p>
                        </div>
                      )}
                    </div>

                    <div className="p-8 bg-slate-900/50 flex flex-col justify-between">
                      <div className="space-y-6">
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400">爆款文案</h4>
                            {results.copy && (
                              <button
                                onClick={() => copyToClipboard(results.copy!, 'copy')}
                                className={`text-xs px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                                  copiedField === 'copy' 
                                    ? 'bg-green-500/20 text-green-400' 
                                    : 'bg-slate-800 text-slate-400 hover:bg-blue-500/20 hover:text-blue-400'
                                }`}
                              >
                                <i className={`fas ${copiedField === 'copy' ? 'fa-check' : 'fa-copy'}`}></i>
                                {copiedField === 'copy' ? '已复制' : '复制'}
                              </button>
                            )}
                          </div>
                          {results.copy ? (
                            <div className="p-5 bg-slate-950/80 rounded-2xl border border-white/5 text-slate-200 leading-relaxed whitespace-pre-line text-sm shadow-inner">
                              {results.copy}
                            </div>
                          ) : (
                            <div className="h-40 bg-slate-800/30 rounded-2xl animate-pulse"></div>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-green-400">一句话评论</h4>
                            {results.comment && (
                              <button
                                onClick={() => copyToClipboard(results.comment!, 'comment')}
                                className={`text-xs px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                                  copiedField === 'comment' 
                                    ? 'bg-green-500/20 text-green-400' 
                                    : 'bg-slate-800 text-slate-400 hover:bg-green-500/20 hover:text-green-400'
                                }`}
                              >
                                <i className={`fas ${copiedField === 'comment' ? 'fa-check' : 'fa-copy'}`}></i>
                                {copiedField === 'comment' ? '已复制' : '复制'}
                              </button>
                            )}
                          </div>
                          {results.comment ? (
                            <div className="p-4 bg-slate-950/80 rounded-2xl border border-green-500/10 text-slate-200 leading-relaxed text-sm shadow-inner">
                              <i className="fas fa-comment text-green-400 mr-2"></i>
                              {results.comment}
                            </div>
                          ) : (
                            <div className="h-12 bg-slate-800/30 rounded-2xl animate-pulse"></div>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-pink-400">治愈文案</h4>
                            {results.healingCopy && (
                              <button
                                onClick={() => copyToClipboard(results.healingCopy!, 'healing')}
                                className={`text-xs px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                                  copiedField === 'healing' 
                                    ? 'bg-green-500/20 text-green-400' 
                                    : 'bg-slate-800 text-slate-400 hover:bg-pink-500/20 hover:text-pink-400'
                                }`}
                              >
                                <i className={`fas ${copiedField === 'healing' ? 'fa-check' : 'fa-copy'}`}></i>
                                {copiedField === 'healing' ? '已复制' : '复制'}
                              </button>
                            )}
                          </div>
                          {results.healingCopy ? (
                            <div className="p-4 bg-slate-950/80 rounded-2xl border border-pink-500/10 text-slate-200 leading-relaxed text-sm shadow-inner">
                              <i className="fas fa-heart text-pink-400 mr-2"></i>
                              {results.healingCopy}
                            </div>
                          ) : (
                            <div className="h-16 bg-slate-800/30 rounded-2xl animate-pulse"></div>
                          )}
                        </div>
                      </div>

                      <div className="pt-8 border-t border-slate-800 grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-[9px] text-slate-500 uppercase font-black mb-1">引擎</div>
                          <div className="text-[11px] font-bold text-white">Gemini 3 Pro</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500 uppercase font-black mb-1">分辨率</div>
                          <div className="text-[11px] font-bold text-white">2K 超清 (9:16)</div>
                        </div>
                      </div>
                    </div>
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
