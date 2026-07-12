import React from 'react';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

export default function MedicineCardSkeleton() {
  return (
    <SkeletonTheme baseColor="#e2e8f0" highlightColor="#f1f5f9">
      <div 
        className="skeleton-card" 
        style={{ 
          padding: '20px 16px', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '16px', 
          background: 'var(--bg-card)', 
          border: '1px solid var(--border-color)', 
          borderRadius: 'var(--radius-md)' 
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
            <Skeleton width="60%" height={18} />
            <Skeleton width="40%" height={12} />
          </div>
          <Skeleton width={65} height={20} borderRadius={12} />
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton width={70} height={22} />
          <div style={{ display: 'flex', gap: '12px' }}>
            <Skeleton circle width={44} height={44} />
            <Skeleton circle width={44} height={44} />
          </div>
        </div>
      </div>
    </SkeletonTheme>
  );
}
