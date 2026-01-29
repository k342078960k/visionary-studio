
import React, { useState } from 'react';
import { testTextModel, testImageModel, MODEL_CONFIG } from '../services/geminiService';

interface ApiKeyManagerProps {
  onKeyValidated: (apiKey: string) => void;
  savedKey: string | null;
}

type TestStatus = 'idle' | 'testing' | 'success' | 'failed';

interface ModelTestState {
  text: TestStatus;
  image: TestStatus;
  textError?: string;
  imageError?: string;
}

const ApiKeyManager: React.FC<ApiKeyManagerProps> = ({ onKeyValidated, savedKey }) => {
  const [apiKey, setApiKey] = useState(savedKey || '');
  const [showKey, setShowKey] = useState(false);
  const [testStatus, setTestStatus] = useState<ModelTestState>({ text: 'idle', image: 'idle' });
  const [errorMessage, setErrorMessage] = useState('');

  const isAllPassed = testStatus.text === 'success' && testStatus.image === 'success';
  const isTesting = testStatus.text === 'testing' || testStatus.image === 'testing';

  const handleTest = async () => {
    if (!apiKey.trim()) {
      setErrorMessage('请输入 API Key');
      return;
    }

    setErrorMessage('');
    setTestStatus({ text: 'testing', image: 'idle' });

    // 测试文本模型
    const textResult = await testTextModel(apiKey.trim());
    if (!textResult.success) {
      setTestStatus({ text: 'failed', image: 'idle', textError: textResult.error });
      setErrorMessage(`文本模型连接失败: ${textResult.error || '未知错误'}`);
      return;
    }
    
    setTestStatus({ text: 'success', image: 'testing' });

    // 测试图像模型
    const imageResult = await testImageModel(apiKey.trim());
    if (!imageResult.success) {
      setTestStatus({ text: 'success', image: 'failed', imageError: imageResult.error });
      setErrorMessage(`图像模型连接失败: ${imageResult.error || '未知错误'}`);
      return;
    }

    setTestStatus({ text: 'success', image: 'success' });
  };

  const handleSaveAndContinue = () => {
    localStorage.setItem('gemini_api_key', apiKey.trim());
    onKeyValidated(apiKey.trim());
  };

  const getStatusIcon = (status: TestStatus) => {
    switch (status) {
      case 'testing':
        return <i className="fas fa-spinner fa-spin text-blue-400"></i>;
      case 'success':
        return <i className="fas fa-check-circle text-green-400"></i>;
      case 'failed':
        return <i className="fas fa-times-circle text-red-400"></i>;
      default:
        return <i className="fas fa-circle text-slate-600"></i>;
    }
  };

  const getStatusText = (status: TestStatus) => {
    switch (status) {
      case 'testing':
        return '测试中...';
      case 'success':
        return '连接成功';
      case 'failed':
        return '连接失败';
      default:
        return '待测试';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-xl p-6">
      <div className="bg-slate-900 border border-white/10 rounded-3xl p-10 max-w-lg w-full shadow-2xl relative overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* 顶部装饰条 */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
        
        {/* 图标 */}
        <div className="w-20 h-20 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-8 text-blue-400 text-3xl border border-blue-500/20">
          <i className="fas fa-key"></i>
        </div>
        
        {/* 标题 */}
        <h2 className="text-3xl font-bold mb-3 text-white text-center">配置 API Key</h2>
        <p className="text-slate-400 mb-8 text-sm text-center leading-relaxed">
          请输入您的 <span className="text-blue-400 font-semibold">Gemini API Key</span>，我们将测试两个模型的连通性
        </p>

        {/* API Key 输入框 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Gemini API Key
          </label>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-4 py-4 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-12 font-mono text-sm"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
            >
              <i className={`fas ${showKey ? 'fa-eye-slash' : 'fa-eye'}`}></i>
            </button>
          </div>
        </div>

        {/* 模型测试状态 */}
        <div className="mb-6 space-y-3">
          <div className="text-sm font-medium text-slate-300 mb-3">模型连通性测试</div>
          
          <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-purple-500/10 rounded-lg flex items-center justify-center">
                <i className="fas fa-comment-dots text-purple-400 text-sm"></i>
              </div>
              <div>
                <div className="text-sm font-medium text-white">文本模型</div>
                <div className="text-xs text-slate-500">{MODEL_CONFIG.textModel}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {getStatusIcon(testStatus.text)}
              <span className={`text-xs ${testStatus.text === 'success' ? 'text-green-400' : testStatus.text === 'failed' ? 'text-red-400' : 'text-slate-400'}`}>
                {getStatusText(testStatus.text)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center">
                <i className="fas fa-image text-blue-400 text-sm"></i>
              </div>
              <div>
                <div className="text-sm font-medium text-white">图像模型</div>
                <div className="text-xs text-slate-500">{MODEL_CONFIG.imageModel}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {getStatusIcon(testStatus.image)}
              <span className={`text-xs ${testStatus.image === 'success' ? 'text-green-400' : testStatus.image === 'failed' ? 'text-red-400' : 'text-slate-400'}`}>
                {getStatusText(testStatus.image)}
              </span>
            </div>
          </div>
        </div>

        {/* 错误信息 */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-500/30 rounded-xl">
            <div className="flex items-start gap-3">
              <i className="fas fa-exclamation-triangle text-red-400 mt-0.5 flex-shrink-0"></i>
              <div className="text-sm text-red-300 break-all">
                <p className="font-medium mb-1">连接失败</p>
                <p className="text-red-400/80 text-xs">{errorMessage}</p>
              </div>
            </div>
          </div>
        )}

        {/* 提示信息 */}
        <div className="mb-6 p-4 bg-blue-900/20 border border-blue-500/30 rounded-xl">
          <div className="flex items-start gap-3">
            <i className="fas fa-info-circle text-blue-400 mt-0.5 flex-shrink-0"></i>
            <div className="text-xs text-blue-300/80">
              <p className="mb-1">使用 Google 官方 API 服务器</p>
              <p>如无法访问，请确保网络能连接 Google 服务</p>
            </div>
          </div>
        </div>

        {/* 按钮 */}
        <div className="space-y-3">
          {!isAllPassed ? (
            <button
              onClick={handleTest}
              disabled={isTesting || !apiKey.trim()}
              className={`w-full py-4 px-6 rounded-2xl font-bold text-white transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2
                ${isTesting || !apiKey.trim() 
                  ? 'bg-slate-700 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-500/25'
                }`}
            >
              {isTesting ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  测试中...
                </>
              ) : (
                <>
                  <i className="fas fa-plug"></i>
                  测试连接
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleSaveAndContinue}
              className="w-full py-4 px-6 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 rounded-2xl font-bold text-white transition-all shadow-lg shadow-green-500/25 active:scale-95 flex items-center justify-center gap-2"
            >
              <i className="fas fa-check"></i>
              保存并继续
            </button>
          )}
          
          <a 
            href="https://aistudio.google.com/apikey" 
            target="_blank" 
            rel="noopener noreferrer"
            className="block text-center text-xs text-slate-500 hover:text-blue-400 underline transition-colors"
          >
            还没有 API Key？点击获取
          </a>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyManager;
