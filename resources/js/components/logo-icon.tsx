import { useId } from 'react';

export function LogoIcon({ className = 'h-8 w-8' }: { className?: string }) {
    const id = `logo${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

    return (
        <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
                {/* Top layer gradients (brightest) */}
                <linearGradient id={`${id}-top-face`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#00d4ff"></stop>
                    <stop offset="50%" stopColor="#a855f7"></stop>
                    <stop offset="100%" stopColor="#1a1a2e"></stop>
                </linearGradient>
                <linearGradient id={`${id}-top-left`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#00a8cc"></stop>
                    <stop offset="50%" stopColor="#7c3aed"></stop>
                    <stop offset="100%" stopColor="#15152a"></stop>
                </linearGradient>
                <linearGradient id={`${id}-top-right`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#0090b0"></stop>
                    <stop offset="50%" stopColor="#6d28d9"></stop>
                    <stop offset="100%" stopColor="#0f0f1a"></stop>
                </linearGradient>

                {/* Middle layer gradients (noticeably darker) */}
                <linearGradient id={`${id}-mid-face`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#007a99"></stop>
                    <stop offset="50%" stopColor="#6b21a8"></stop>
                    <stop offset="100%" stopColor="#0f0f1a"></stop>
                </linearGradient>
                <linearGradient id={`${id}-mid-left`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#005c73"></stop>
                    <stop offset="50%" stopColor="#4c1d95"></stop>
                    <stop offset="100%" stopColor="#0a0a14"></stop>
                </linearGradient>
                <linearGradient id={`${id}-mid-right`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#004d60"></stop>
                    <stop offset="50%" stopColor="#3b1580"></stop>
                    <stop offset="100%" stopColor="#08080f"></stop>
                </linearGradient>

                {/* Bottom layer gradients (much darker) */}
                <linearGradient id={`${id}-bot-face`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#004455"></stop>
                    <stop offset="50%" stopColor="#4c1d95"></stop>
                    <stop offset="100%" stopColor="#080812"></stop>
                </linearGradient>
                <linearGradient id={`${id}-bot-left`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#003040"></stop>
                    <stop offset="50%" stopColor="#2e1065"></stop>
                    <stop offset="100%" stopColor="#05050a"></stop>
                </linearGradient>
                <linearGradient id={`${id}-bot-right`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#002530"></stop>
                    <stop offset="50%" stopColor="#1e0a50"></stop>
                    <stop offset="100%" stopColor="#030308"></stop>
                </linearGradient>
            </defs>

            {/* Bottom layer (much darker) */}
            <g transform="translate(0, 12)">
                <path d="M50 35 L15 55 L50 75 L85 55 Z" fill={`url(#${id}-bot-face)`} stroke="none"></path>
                <path d="M15 55 L15 62 L50 82 L50 75 Z" fill={`url(#${id}-bot-left)`} stroke="none"></path>
                <path d="M85 55 L85 62 L50 82 L50 75 Z" fill={`url(#${id}-bot-right)`} stroke="none"></path>
                <path d="M50 35 L15 55 L15 62 L50 82 L85 62 L85 55 Z" fill="none" stroke="#06b6d4" strokeWidth="1.5" strokeLinejoin="round"></path>
                <path d="M15 55 L50 75 L85 55" fill="none" stroke="#06b6d4" strokeWidth="1.5" strokeLinejoin="round"></path>
            </g>

            {/* Middle layer (noticeably darker) */}
            <g transform="translate(0, 0)">
                <path d="M50 35 L15 55 L50 75 L85 55 Z" fill={`url(#${id}-mid-face)`} stroke="none"></path>
                <path d="M15 55 L15 62 L50 82 L50 75 Z" fill={`url(#${id}-mid-left)`} stroke="none"></path>
                <path d="M85 55 L85 62 L50 82 L50 75 Z" fill={`url(#${id}-mid-right)`} stroke="none"></path>
                <path d="M50 35 L15 55 L15 62 L50 82 L85 62 L85 55 Z" fill="none" stroke="#06b6d4" strokeWidth="1.5" strokeLinejoin="round"></path>
                <path d="M15 55 L50 75 L85 55" fill="none" stroke="#06b6d4" strokeWidth="1.5" strokeLinejoin="round"></path>
            </g>

            {/* Top layer (brightest) */}
            <g transform="translate(0, -12)">
                <path d="M50 35 L15 55 L50 75 L85 55 Z" fill={`url(#${id}-top-face)`} stroke="none"></path>
                <path d="M15 55 L15 62 L50 82 L50 75 Z" fill={`url(#${id}-top-left)`} stroke="none"></path>
                <path d="M85 55 L85 62 L50 82 L50 75 Z" fill={`url(#${id}-top-right)`} stroke="none"></path>
                <path d="M50 35 L15 55 L15 62 L50 82 L85 62 L85 55 Z" fill="none" stroke="#06b6d4" strokeWidth="1.5" strokeLinejoin="round"></path>
                <path d="M15 55 L50 75 L85 55" fill="none" stroke="#06b6d4" strokeWidth="1.5" strokeLinejoin="round"></path>
            </g>
        </svg>
    );
}
