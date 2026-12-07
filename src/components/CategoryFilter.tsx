import React from 'react';
import { useApp } from '../context/AppContext';
import { CategoryType } from '../types';
import { Pill, PartyPopper, ShoppingCart, Wrench, Utensils, LayoutGrid } from 'lucide-react';

interface CategoryItem {
  id: CategoryType;
  label: string;
  icon: React.ReactNode;
  bgActive: string;
  countKey?: string;
}

export const CategoryFilter: React.FC = () => {
  const { selectedCategory, setSelectedCategory, shops } = useApp();

  const getCount = (cat: CategoryType) => {
    if (cat === 'all') return shops.length;
    return shops.filter((s) => s.category === cat).length;
  };

  const categories: CategoryItem[] = [
    {
      id: 'all',
      label: 'All Stores',
      icon: <LayoutGrid className="w-4 h-4" />,
      bgActive: 'bg-slate-900 text-white'
    },
    {
      id: 'medicine',
      label: 'Medicine & Health',
      icon: <Pill className="w-4 h-4 text-rose-500" />,
      bgActive: 'bg-rose-600 text-white'
    },
    {
      id: 'functions',
      label: 'Big Function & Events',
      icon: <PartyPopper className="w-4 h-4 text-amber-500" />,
      bgActive: 'bg-amber-600 text-white'
    },
    {
      id: 'groceries',
      label: 'Groceries & Essentials',
      icon: <ShoppingCart className="w-4 h-4 text-emerald-500" />,
      bgActive: 'bg-emerald-600 text-white'
    },
    {
      id: 'hardware',
      label: 'Hardware & Electric',
      icon: <Wrench className="w-4 h-4 text-indigo-500" />,
      bgActive: 'bg-indigo-600 text-white'
    },
    {
      id: 'food',
      label: 'Sweets & Bulk Food',
      icon: <Utensils className="w-4 h-4 text-orange-500" />,
      bgActive: 'bg-orange-600 text-white'
    }
  ];

  return (
    <div className="py-2 overflow-x-auto scrollbar-none">
      <div className="flex items-center gap-2 px-3.5 min-w-max">
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const count = getCount(cat.id);

          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shadow-sm active:scale-95 ${
                isSelected
                  ? cat.bgActive
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
              }`}
            >
              <span className={isSelected ? 'text-white' : ''}>{cat.icon}</span>
              <span>{cat.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-0.5 ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

