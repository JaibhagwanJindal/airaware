'use client';

import { useEffect, useState } from 'react';
import {
  Baby,
  Car,
  Check,
  CheckCircle2,
  Home,
  Wind,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AqiCategory } from '@/types/air-quality';

interface ActionItem {
  id: string;
  category: 'outdoor' | 'indoor' | 'travel' | 'sensitive';
  title: string;
  action: string;
  impact: string;
  urgency: 'high' | 'moderate' | 'low';
}

interface WhatShouldIDoGridProps {
  aqi: number | null;
  aqiCategory: AqiCategory | null;
}

export function WhatShouldIDoGrid({ aqi, aqiCategory }: WhatShouldIDoGridProps) {
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !window.localStorage?.getItem) return;
      const key = `airaware:checklist:${new Date().toISOString().slice(0, 10)}`;
      const saved = window.localStorage.getItem(key);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCompletedIds(parsed.filter((v): v is string => typeof v === 'string'));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const isSevere = aqiCategory === 'Severe' || (aqi !== null && aqi > 400);
  const isPoorOrWorse =
    isSevere ||
    aqiCategory === 'Very Poor' ||
    aqiCategory === 'Poor' ||
    (aqi !== null && aqi > 200);

  const actions: ActionItem[] = [
    {
      id: 'act-outdoor',
      category: 'outdoor',
      title: 'Outdoor Activity',
      action: isPoorOrWorse
        ? 'Avoid strenuous morning exercise outdoors; shift workouts inside.'
        : 'Outdoor recreation is fine, but avoid heavily congested roadways.',
      impact: isPoorOrWorse
        ? 'Moving strenuous exercise indoors lowers your breathing rate and reduces exposure to elevated outdoor particulates.'
        : 'Helps keep particulate and ozone intake within comfortable limits.',
      urgency: isSevere ? 'high' : isPoorOrWorse ? 'high' : 'low',
    },
    {
      id: 'act-indoor',
      category: 'indoor',
      title: 'Indoor Air Hacks',
      action: isPoorOrWorse
        ? 'Keep windows sealed until noon; run HEPA air filter & wet-mop floors.'
        : 'Ventilate rooms during warm midday dispersion hours (12 PM – 3 PM).',
      impact:
        'Wet-mopping helps avoid kicking settled dust particles back into indoor air.',
      urgency: isPoorOrWorse ? 'high' : 'moderate',
    },
    {
      id: 'act-travel',
      category: 'travel',
      title: 'Travel & Commuting',
      action: isPoorOrWorse
        ? 'Wear a certified N95 / FFP2 mask outdoors; keep vehicle air on recirculation.'
        : 'Standard travel is safe; consider public transport to lower city emissions.',
      impact:
        'A well-fitted N95 or FFP2 respirator helps reduce inhalation of fine airborne particulates during outdoor commutes.',
      urgency: isPoorOrWorse ? 'high' : 'low',
    },
    {
      id: 'act-sensitive',
      category: 'sensitive',
      title: 'Sensitive & Family Care',
      action: isPoorOrWorse
        ? 'Keep children, elderly and asthma patients indoors; keep inhalers ready.'
        : 'Sensitive groups can engage in normal activities with standard hydration.',
      impact:
        'Limiting outdoor time for sensitive groups helps reduce respiratory irritation during high-pollution periods.',
      urgency: isPoorOrWorse ? 'high' : 'low',
    },
  ];

  const toggleAction = (id: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        if (typeof window !== 'undefined' && window.localStorage?.setItem) {
          const key = `airaware:checklist:${new Date().toISOString().slice(0, 10)}`;
          window.localStorage.setItem(key, JSON.stringify(next));
        }
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const getIcon = (cat: ActionItem['category']) => {
    switch (cat) {
      case 'outdoor':
        return <Wind size={18} />;
      case 'indoor':
        return <Home size={18} />;
      case 'travel':
        return <Car size={18} />;
      case 'sensitive':
        return <Baby size={18} />;
    }
  };

  return (
    <section aria-labelledby="what-to-do-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="what-to-do-heading"
            className="font-[Manrope,sans-serif] text-[16px] font-bold text-[#1d302e]"
          >
            What Should I Do Right Now?
          </h2>
          <p className="text-[12px] text-[#5c6e67]">
            Tailored actionable guidance based on current air quality
          </p>
        </div>
        {completedIds.length > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef6f1] px-3 py-1 text-[11.5px] font-semibold text-[#205d49]">
            <CheckCircle2 size={13} />
            <span>
              {completedIds.length} of {actions.length} precautions completed
            </span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map((item) => {
          const isDone = completedIds.includes(item.id);
          return (
            <div
              key={item.id}
              className={cn(
                'flex flex-col justify-between rounded-xl border p-4 transition-all',
                isDone
                  ? 'border-[#c6dfd0] bg-[#f4f9f6]'
                  : 'border-[#dfe8e2] bg-white hover:border-[#205d49]/40',
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={cn(
                      'grid h-8 w-8 place-items-center rounded-lg',
                      isDone
                        ? 'bg-[#205d49] text-white'
                        : 'bg-[#edf5f0] text-[#205d49]',
                    )}
                  >
                    {getIcon(item.category)}
                  </div>
                  <span
                    className={cn(
                      'rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                      item.urgency === 'high'
                        ? 'bg-[#fdf0ee] text-[#b8382c]'
                        : item.urgency === 'moderate'
                          ? 'bg-[#fff6e6] text-[#9c6312]'
                          : 'bg-[#edf5f0] text-[#2e765d]',
                    )}
                  >
                    {item.urgency === 'high' ? 'High Alert' : 'Standard'}
                  </span>
                </div>

                <h3 className="mt-3 font-[Manrope,sans-serif] text-[13.5px] font-bold text-[#1d302e]">
                  {item.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#3d5048]">
                  {item.action}
                </p>

                <div className="mt-2.5 rounded-lg bg-[#f9fbfa] p-2 text-[11px] text-[#63756d]">
                  <strong className="text-[#33463f]">Why:</strong> {item.impact}
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleAction(item.id)}
                className={cn(
                  'mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11.5px] font-semibold transition-colors',
                  isDone
                    ? 'border-[#205d49] bg-[#205d49] text-white'
                    : 'border-[#d7e3dc] bg-white text-[#33463f] hover:bg-[#f1f6f3]',
                )}
              >
                {isDone ? (
                  <>
                    <Check size={13} />
                    <span>Done today</span>
                  </>
                ) : (
                  <span>Mark as done</span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
