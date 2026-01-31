import React, { useEffect } from 'react'
import { CheckCircle, AlertCircle, X, Info } from 'lucide-react'
import './Toast.css'

export type ToastType = 'success' | 'error' | 'info'

interface ToastProps {
    message: string
    type: ToastType
    onClose: () => void
    duration?: number
}

const Toast: React.FC<ToastProps> = ({ message, type, onClose, duration = 3000 }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose()
        }, duration)

        return () => clearTimeout(timer)
    }, [duration, onClose])

    const getIcon = () => {
        switch (type) {
            case 'success':
                return <CheckCircle size={20} className="toast-icon success" />
            case 'error':
                return <AlertCircle size={20} className="toast-icon error" />
            case 'info':
                return <Info size={20} className="toast-icon info" />
        }
    }

    return (
        <div className={`toast-notification ${type} animate-slide-in`}>
            {getIcon()}
            <span className="toast-message">{message}</span>
            <button className="toast-close" onClick={onClose}>
                <X size={16} />
            </button>
        </div>
    )
}

export default Toast
