import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell,
  ResponsiveContainer
} from 'recharts';
import { 
  Wallet, 
  TrendingUp, 
  Plus, 
  Trash2, 
  Calendar,
  Filter,
  Download,
  Upload
} from 'lucide-react';
import './App.css';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then(registration => {
        console.log('Service Worker registrado com sucesso:', registration);
      })
      .catch(error => {
        console.log('Falha ao registrar Service Worker:', error);
      });
  });
}

const COLORS = [
  '#3b82f6', // Blue primary
  '#8b5cf6', // Purple primary
  '#10b981', // Green (success)
  '#ef4444', // Red (error)
  '#06b6d4', // Cyan
  '#6366f1', // Indigo
  '#14b8a6', // Teal
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#84cc16', // Lime
  '#0ea5e9', // Sky
  '#64748b'  // Slate
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ 
        background: 'rgba(15, 23, 42, 0.98)',
        padding: '16px', 
        borderRadius: '12px', 
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(12px)',
        minWidth: '180px'
      }}>
        <p style={{ 
          margin: 0, 
          fontWeight: 700, 
          color: '#f1f5f9', 
          marginBottom: '12px', 
          fontSize: '13px',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          {label}
        </p>
        {payload.map((entry, index) => (
          <div key={index} style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            marginBottom: index < payload.length - 1 ? '8px' : '0',
            padding: '8px 0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ 
                width: '10px', 
                height: '10px', 
                borderRadius: '50%', 
                backgroundColor: entry.color
              }} />
              <span style={{ 
                fontWeight: 500, 
                color: '#cbd5e1', 
                fontSize: '13px'
              }}>
                {entry.name}
              </span>
            </div>
            <span style={{ 
              fontWeight: 600, 
              color: '#f1f5f9', 
              fontSize: '14px',
              fontFamily: 'monospace'
            }}>
              R$ {entry.value.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

function App() {
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('transactions');
    return saved ? JSON.parse(saved) : [];
  });

  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    type: 'expense',
    category: '',
    date: new Date().toISOString().split('T')[0]
  });

  const [filter, setFilter] = useState('all');

  const handleExport = () => {
    const data = JSON.stringify(transactions, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financeiro-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (Array.isArray(data)) {
            setTransactions(data);
          } else {
            alert('Formato de arquivo inválido');
          }
        } catch (error) {
          alert('Erro ao ler o arquivo');
        }
      };
      reader.readAsText(file);
    }
  };

  useEffect(() => {
    localStorage.setItem('transactions', JSON.stringify(transactions));
  }, [transactions]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const newTransaction = {
      id: Date.now(),
      ...formData,
      amount: parseFloat(formData.amount)
    };
    setTransactions([...transactions, newTransaction]);
    setFormData({
      description: '',
      amount: '',
      type: 'expense',
      category: '',
      date: new Date().toISOString().split('T')[0]
    });
  };

  const deleteTransaction = (id) => {
    setTransactions(transactions.filter(t => t.id !== id));
  };

  const getFilteredTransactions = () => {
    if (filter === 'all') return transactions;
    
    const now = new Date();
    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      if (filter === 'month') {
        return transactionDate.getMonth() === now.getMonth() && 
               transactionDate.getFullYear() === now.getFullYear();
      }
      if (filter === 'week') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return transactionDate >= weekAgo;
      }
      return true;
    });
  };

  const filteredTransactions = getFilteredTransactions();

  const income = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expenses = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expenses;

  const getCategoryData = () => {
    const categories = {};
    filteredTransactions.forEach(t => {
      if (t.type === 'expense') {
        categories[t.category] = (categories[t.category] || 0) + t.amount;
      }
    });
    return Object.entries(categories).map(([name, value]) => ({ name, value }));
  };

  const getMonthlyData = () => {
    const months = {};
    filteredTransactions.forEach(t => {
      const date = new Date(t.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!months[monthKey]) {
        months[monthKey] = { month: monthKey, income: 0, expenses: 0 };
      }
      if (t.type === 'income') {
        months[monthKey].income += t.amount;
      } else {
        months[monthKey].expenses += t.amount;
      }
    });
    return Object.values(months).sort((a, b) => a.month.localeCompare(b.month));
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#0f172a',
      padding: '2rem'
    }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <h1 style={{ 
            fontSize: '1.75rem', 
            fontWeight: '600', 
            color: '#f1f5f9', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.75rem'
          }}>
            <Wallet color="#3b82f6" size={28} />
            Dashboard Financeiro
          </h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handleExport}
              style={{ 
                background: 'rgba(59, 130, 246, 0.1)', 
                color: '#3b82f6', 
                padding: '0.5rem 1rem', 
                borderRadius: '6px', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.375rem',
                fontSize: '0.8rem',
                fontWeight: '500',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                transition: 'all 0.15s'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(59, 130, 246, 0.2)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(59, 130, 246, 0.1)'}
            >
              <Download size={16} />
              Exportar
            </button>
            <label style={{ 
              background: 'rgba(139, 92, 246, 0.1)', 
              color: '#8b5cf6', 
              padding: '0.5rem 1rem', 
              borderRadius: '6px', 
              cursor: 'pointer', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.375rem',
              fontSize: '0.8rem',
              fontWeight: '500',
              border: '1px solid rgba(139, 92, 246, 0.2)',
              transition: 'all 0.15s'
            }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(139, 92, 246, 0.2)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(139, 92, 246, 0.1)'}
            >
              <Upload size={16} />
              Importar
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ 
            background: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
            padding: '1.25rem', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            border: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <div>
              <p style={{ 
                color: '#94a3b8', 
                fontSize: '0.75rem', 
                fontWeight: '500', 
                marginBottom: '0.25rem'
              }}>Saldo Total</p>
              <p style={{ 
                fontSize: '1.75rem', 
                fontWeight: '600', 
                color: '#f1f5f9', 
                lineHeight: 1.2,
                fontFamily: 'monospace'
              }}>
                R$ {balance.toFixed(2)}
              </p>
              <p style={{ 
                color: balance >= 0 ? '#10b981' : '#ef4444', 
                fontSize: '0.75rem', 
                marginTop: '0.25rem',
                fontWeight: '500'
              }}>
                {balance >= 0 ? 'Positivo' : 'Negativo'}
              </p>
            </div>
            <Wallet color="#3b82f6" size={24} />
          </div>

          <div style={{ 
            background: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
            padding: '1.25rem', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            border: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <div>
              <p style={{ 
                color: '#94a3b8', 
                fontSize: '0.75rem', 
                fontWeight: '500', 
                marginBottom: '0.25rem'
              }}>Receitas</p>
              <p style={{ 
                fontSize: '1.75rem', 
                fontWeight: '600', 
                color: '#f1f5f9', 
                lineHeight: 1.2,
                fontFamily: 'monospace'
              }}>
                R$ {income.toFixed(2)}
              </p>
              <p style={{ 
                color: '#94a3b8', 
                fontSize: '0.75rem', 
                marginTop: '0.25rem',
                fontWeight: '500'
              }}>
                {expenses > 0 ? `Economia: ${((income - expenses) / income * 100).toFixed(0)}%` : 'Sem despesas'}
              </p>
            </div>
            <TrendingUp color="#10b981" size={24} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ 
            background: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
            padding: '1.25rem',
            border: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f1f5f9' }}>
                <Calendar size={18} color="#3b82f6" />
                Evolução Mensal
              </h2>
              <span style={{ 
                padding: '2px 8px', 
                background: 'rgba(59, 130, 246, 0.1)', 
                borderRadius: '12px', 
                fontSize: '0.7rem', 
                fontWeight: '500', 
                color: '#94a3b8'
              }}>
                {getMonthlyData().length} meses
              </span>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={getMonthlyData()} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                <defs>
                  <linearGradient id="gradientIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.6}/>
                  </linearGradient>
                  <linearGradient id="gradientExpenses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.6}/>
                  </linearGradient>
                </defs>
                <CartesianGrid 
                  strokeDasharray="3 3" 
                  stroke="rgba(255, 255, 255, 0.05)" 
                  vertical={false}
                />
                <XAxis 
                  dataKey="month" 
                  style={{ fontSize: '11px', fontWeight: '500' }}
                  tick={{ fill: '#94a3b8' }}
                  axisLine={{ stroke: 'rgba(255, 255, 255, 0.05)', strokeWidth: 1 }}
                  tickLine={{ stroke: 'rgba(255, 255, 255, 0.05)' }}
                />
                <YAxis 
                  style={{ fontSize: '11px', fontWeight: '500' }}
                  tick={{ fill: '#94a3b8' }}
                  axisLine={{ stroke: 'rgba(255, 255, 255, 0.05)', strokeWidth: 1 }}
                  tickLine={{ stroke: 'rgba(255, 255, 255, 0.05)' }}
                  tickFormatter={(value) => `R$ ${value}`}
                />
                <Tooltip 
                  content={<CustomTooltip />}
                  cursor={{ fill: 'rgba(59, 130, 246, 0.05)' }}
                />
                <Legend 
                  wrapperStyle={{ paddingTop: '12px' }}
                  iconType="circle"
                  verticalAlign="bottom"
                  height={30}
                />
                <Bar 
                  dataKey="income" 
                  fill="url(#gradientIncome)" 
                  name="Receitas" 
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                  animationDuration={600}
                />
                <Bar 
                  dataKey="expenses" 
                  fill="url(#gradientExpenses)" 
                  name="Despesas" 
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                  animationDuration={600}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={{ 
            background: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
            padding: '1.25rem',
            border: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f1f5f9' }}>
                <Filter size={18} color="#8b5cf6" />
                Distribuição de Despesas
              </h2>
              <span style={{ 
                padding: '2px 8px', 
                background: 'rgba(139, 92, 246, 0.1)', 
                borderRadius: '12px', 
                fontSize: '0.7rem', 
                fontWeight: '500', 
                color: '#94a3b8'
              }}>
                {getCategoryData().length} categorias
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: '1.5rem' }}>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <defs>
                    {COLORS.map((color, index) => (
                      <linearGradient key={`gradient-${index}`} id={`gradient-${index}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity={0.85}/>
                        <stop offset="100%" stopColor={color} stopOpacity={0.65}/>
                      </linearGradient>
                    ))}
                  </defs>
                  <Pie
                    data={getCategoryData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                    outerRadius={90}
                    innerRadius={45}
                    fill="#8884d8"
                    dataKey="value"
                    paddingAngle={2}
                    animationDuration={600}
                  >
                    {getCategoryData().map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={`url(#gradient-${index})`} 
                        stroke="rgba(255, 255, 255, 0.08)" 
                        strokeWidth={1}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {getCategoryData().length > 0 ? getCategoryData().map((category, index) => (
                  <div key={index} style={{ 
                    padding: '0.625rem',
                    background: 'rgba(255, 255, 255, 0.03)',
                    borderRadius: '6px',
                    border: '1px solid rgba(255, 255, 255, 0.04)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <div style={{ 
                          width: '8px', 
                          height: '8px', 
                          borderRadius: '50%', 
                          backgroundColor: COLORS[index % COLORS.length]
                        }} />
                        <span style={{ fontSize: '0.8rem', fontWeight: '500', color: '#f1f5f9' }}>
                          {category.name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: '600', color: COLORS[index % COLORS.length], fontFamily: 'monospace' }}>
                          R$ {category.value.toFixed(2)}
                        </span>
                        <span style={{ fontSize: '0.7rem', fontWeight: '500', color: '#94a3b8' }}>
                          {((category.value / expenses) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <div style={{ 
                        flex: 1, 
                        height: '3px', 
                        backgroundColor: 'rgba(255, 255, 255, 0.06)', 
                        borderRadius: '1.5px',
                        overflow: 'hidden'
                      }}>
                        <div style={{ 
                          width: `${((category.value / expenses) * 100).toFixed(1)}%`, 
                          height: '100%', 
                          background: COLORS[index % COLORS.length],
                          borderRadius: '1.5px',
                          transition: 'width 0.2s ease-in-out'
                        }} />
                      </div>
                    </div>
                  </div>
                )) : (
                  <p style={{ color: '#94a3b8', textAlign: 'center', fontSize: '0.8rem' }}>Sem despesas registradas</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)', gap: '1rem' }}>
          <div style={{ 
            background: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
            padding: '1.25rem',
            border: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <h2 style={{ 
              fontSize: '1rem', 
              fontWeight: '600', 
              marginBottom: '1rem', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              color: '#f1f5f9'
            }}>
              <Plus size={18} color="#3b82f6" />
              Nova Transação
            </h2>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '500', color: '#94a3b8', marginBottom: '0.375rem' }}>Descrição</label>
                <input
                  type="text"
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ 
                    width: '100%', 
                    padding: '0.625rem 0.875rem', 
                    border: '1px solid rgba(255, 255, 255, 0.08)', 
                    borderRadius: '6px', 
                    fontSize: '0.8rem', 
                    backgroundColor: 'rgba(15, 23, 42, 0.6)',
                    color: '#f1f5f9',
                    outline: 'none'
                  }}
                  placeholder="Ex: Salário, Aluguel..."
                  onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                  onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '500', color: '#94a3b8', marginBottom: '0.375rem' }}>Valor</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  style={{ 
                    width: '100%', 
                    padding: '0.625rem 0.875rem', 
                    border: '1px solid rgba(255, 255, 255, 0.08)', 
                    borderRadius: '6px', 
                    fontSize: '0.8rem', 
                    backgroundColor: 'rgba(15, 23, 42, 0.6)',
                    color: '#f1f5f9',
                    outline: 'none'
                  }}
                  placeholder="0.00"
                  onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                  onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '500', color: '#94a3b8', marginBottom: '0.375rem' }}>Tipo</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    style={{ 
                      width: '100%', 
                      padding: '0.625rem 0.875rem', 
                      border: '1px solid rgba(255, 255, 255, 0.08)', 
                      borderRadius: '6px', 
                      fontSize: '0.8rem', 
                      backgroundColor: 'rgba(15, 23, 42, 0.6)',
                      color: '#f1f5f9',
                      outline: 'none'
                    }}
                  >
                    <option value="expense">Despesa</option>
                    <option value="income">Receita</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '500', color: '#94a3b8', marginBottom: '0.375rem' }}>Categoria</label>
                  <input
                    type="text"
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ 
                      width: '100%', 
                      padding: '0.625rem 0.875rem', 
                      border: '1px solid rgba(255, 255, 255, 0.08)', 
                      borderRadius: '6px', 
                      fontSize: '0.8rem', 
                      backgroundColor: 'rgba(15, 23, 42, 0.6)',
                      color: '#f1f5f9',
                      outline: 'none'
                    }}
                    placeholder="Ex: Alimentação"
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '500', color: '#94a3b8', marginBottom: '0.375rem' }}>Data</label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  style={{ 
                    width: '100%', 
                    padding: '0.625rem 0.875rem', 
                    border: '1px solid rgba(255, 255, 255, 0.08)', 
                    borderRadius: '6px', 
                    fontSize: '0.8rem', 
                    backgroundColor: 'rgba(15, 23, 42, 0.6)',
                    color: '#f1f5f9',
                    outline: 'none'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                  onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
                />
              </div>
              <button
                type="submit"
                style={{ 
                  width: '100%', 
                  background: '#3b82f6', 
                  color: '#ffffff', 
                  padding: '0.625rem', 
                  borderRadius: '6px', 
                  cursor: 'pointer', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '0.375rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  transition: 'background 0.15s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#2563eb'}
                onMouseLeave={(e) => e.target.style.background = '#3b82f6'}
              >
                <Plus size={16} />
                Adicionar Transação
              </button>
            </form>
          </div>

          <div style={{ 
            background: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
            padding: '1.25rem',
            border: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f1f5f9' }}>
                <Filter size={18} color="#8b5cf6" />
                Transações
              </h2>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                style={{ 
                  padding: '0.375rem 0.75rem', 
                  border: '1px solid rgba(255, 255, 255, 0.08)', 
                  borderRadius: '16px', 
                  fontSize: '0.7rem', 
                  backgroundColor: 'rgba(15, 23, 42, 0.6)',
                  color: '#94a3b8',
                  fontWeight: '500',
                  outline: 'none'
                }}
              >
                <option value="all">Todas</option>
                <option value="month">Este Mês</option>
                <option value="week">Última Semana</option>
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '18rem', overflowY: 'auto' }}>
              {filteredTransactions.length === 0 ? (
                <p style={{ color: '#94a3b8', textAlign: 'center', padding: '1.5rem 0', fontSize: '0.8rem' }}>Nenhuma transação encontrada</p>
              ) : (
                filteredTransactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between', 
                      padding: '0.75rem', 
                      background: 'rgba(255, 255, 255, 0.02)', 
                      borderRadius: '6px',
                      border: '1px solid rgba(255, 255, 255, 0.04)'
                    }}
                    onMouseEnter={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.04)'}
                    onMouseLeave={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.02)'}
                  >
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: '500', color: '#f1f5f9', fontSize: '0.8rem' }}>{transaction.description}</p>
                      <p style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.125rem' }}>{transaction.category}</p>
                      <p style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '0.0625rem' }}>{new Date(transaction.date).toLocaleDateString('pt-BR')}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <p
                        style={{ 
                          fontWeight: '600', 
                          fontSize: '0.8rem',
                          color: transaction.type === 'income' ? '#10b981' : '#ef4444',
                          fontFamily: 'monospace'
                        }}
                      >
                        {transaction.type === 'income' ? '+' : '-'} R$ {transaction.amount.toFixed(2)}
                      </p>
                      <button
                        onClick={() => deleteTransaction(transaction.id)}
                        style={{ 
                          backgroundColor: 'transparent', 
                          border: 'none', 
                          cursor: 'pointer', 
                          color: '#ef4444',
                          padding: '4px',
                          borderRadius: '4px',
                          transition: 'background 0.15s'
                        }}
                        onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
                        onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
