'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { IconLock, IconArrowLeft, IconCheck } from '@tabler/icons-react';
import Link from 'next/link';
import './resetPassword.css';
import { Spinner } from "@/components/Loading";

import { Button } from '@/components/ui';
function RedefinirSenhaContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const from = searchParams.get('from');

  const isFromSettings = from === 'settings';

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!token) {
      setErrorMsg('Link inválido ou expirado. Por favor, solicite um novo link.');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    
    if (novaSenha !== confirmarSenha) {
      setErrorMsg('As senhas não coincidem.');
      return;
    }
    
    if (novaSenha.length < 6) {
      setErrorMsg('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, novaSenha }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao redefinir a senha.');
      }

      setSuccess(true);
      
      setTimeout(() => {
        if (isFromSettings) {
          router.push('/?page=configuracoes');
        } else {
          router.push('/login');
        }
      }, 3000);
      
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro inesperado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reset-pwd-card glass-panel">
      <Link href={isFromSettings ? "/?page=configuracoes" : "/login"} className="back-link">
        <IconArrowLeft size={20} /> {isFromSettings ? "Voltar para as Configurações" : "Voltar para o Login"}
      </Link>
      
      <h2>{isFromSettings ? "Definir Nova Senha" : "Criar Nova Senha"}</h2>

      {success ? (
        <div className="success-message">
          <IconCheck size={48} className="success-icon" />
          <p>Senha alterada</p>
          <p className="small-text">
            {isFromSettings
              ? "Você será redirecionado para a plataforma..."
              : "Você será redirecionado para o login..."}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="reset-pwd-form">
          <p className="form-description">
            {isFromSettings
              ? "Digite e confirme sua nova senha de acesso."
              : "Crie uma nova senha segura para a sua conta."}
          </p>
          
          {errorMsg && <div className="error-message">{errorMsg}</div>}

          <div className="input-group">
            <IconLock className="input-icon" size={20} />
            <input
              type="password"
              required
              placeholder="Nova Senha"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              disabled={!token || loading}
            />
          </div>
          
          <div className="input-group">
            <IconLock className="input-icon" size={20} />
            <input
              type="password"
              required
              placeholder="Confirmar Nova Senha"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              disabled={!token || loading}
            />
          </div>

          <Button 
            type="submit" 
            disabled={loading || !token} 
            variant="primary"
          >
            {loading ? 'Salvando...' : 'Salvar Nova Senha'}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function RedefinirSenha() {
  return (
    <div className="reset-pwd-container">
      <Suspense fallback={<div className="reset-pwd-card glass-panel"><Spinner label="Carregando…" /></div>}>
        <RedefinirSenhaContent />
      </Suspense>
    </div>
  );
}

