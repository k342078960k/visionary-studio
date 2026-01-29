
import React from 'react';
import { ProcessingState } from '../types';

interface StepIndicatorProps {
  status: ProcessingState['step'];
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ status }) => {
  const steps = [
    { id: 'analyzing', icon: 'fa-magnifying-glass', label: '图像分析' },
    { id: 'generating_image', icon: 'fa-wand-magic-sparkles', label: '图像生成' },
    { id: 'writing_copy', icon: 'fa-pen-nib', label: '文案创作' },
  ];

  const getStepStatus = (stepId: string) => {
    const order = ['idle', 'analyzing', 'generating_image', 'writing_copy', 'completed'];
    const currentIndex = order.indexOf(status);
    const stepIndex = order.indexOf(stepId);

    if (currentIndex > stepIndex || status === 'completed') return 'completed';
    if (currentIndex === stepIndex) return 'active';
    return 'pending';
  };

  return (
    <div className="flex justify-between items-center max-w-lg mx-auto mb-10 relative">
      <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-800 -translate-y-1/2 z-0"></div>
      {steps.map((step) => {
        const stepStatus = getStepStatus(step.id);
        return (
          <div key={step.id} className="relative z-10 flex flex-col items-center group">
            <div className={`
              w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 border-2
              ${stepStatus === 'completed' ? 'bg-green-500 border-green-400 text-white' : 
                stepStatus === 'active' ? 'bg-blue-600 border-blue-400 text-white animate-pulse' : 
                'bg-slate-900 border-slate-700 text-slate-500'}
            `}>
              <i className={`fas ${stepStatus === 'completed' ? 'fa-check' : step.icon}`}></i>
            </div>
            <span className={`mt-3 text-xs font-medium uppercase tracking-wider ${stepStatus === 'active' ? 'text-blue-400' : 'text-slate-500'}`}>
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default StepIndicator;
