import React, { useEffect, useState } from 'react';
import { X, AlertTriangle, AlertCircle, Info } from 'lucide-react';

interface NotificationBannerProps {
  message: string;
  type: 'critical' | 'warning' | 'info';
  onClose: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({ message, type, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Small delay to trigger CSS transition
    requestAnimationFrame(() => setIsVisible(true));
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 300); // Wait for animation
  };

  const config = {
    critical: {
      bg: 'bg-rose-500',
      border: 'border-rose-600',
      icon: <AlertCircle className="w-6 h-6 text-white" />,
      title: 'Critical Alert'
    },
    warning: {
      bg: 'bg-amber-500',
      border: 'border-amber-600',
      icon: <AlertTriangle className="w-6 h-6 text-white" />,
      title: 'Warning'
    },
    info: {
      bg: 'bg-sky-500',
      border: 'border-sky-600',
      icon: <Info className="w-6 h-6 text-white" />,
      title: 'System Notice'
    }
  };

  const style = config[type] || config.info;

  return (
    <div 
      className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-lg px-4 transition-all duration-300 ease-out ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}
    >
      <div className={`${style.bg} rounded-lg shadow-2xl border ${style.border} p-4 flex items-start gap-4 text-white`}>
        <div className="shrink-0 mt-0.5 animate-bounce">
          {style.icon}
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-sm uppercase tracking-wider mb-1">{style.title}</h4>
          <p className="text-sm font-medium leading-relaxed opacity-90">{message}</p>
        </div>
        <button 
          onClick={handleClose}
          className="shrink-0 p-1 hover:bg-white/20 rounded transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};