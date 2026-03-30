import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { PriceReport, Product, Store as StoreType } from '../types';
import { User, Award, History, Package, Tag, Store, Calendar, Loader2, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';

export function Profile() {
  const { user, profile, loading: authLoading } = useAuth();
  const [reports, setReports] = useState<(PriceReport & { product?: Product, store?: StoreType })[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'activity' | 'stats'>('activity');

  useEffect(() => {
    async function fetchActivity() {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'priceReports'),
          where('reportedBy', '==', user.uid),
          orderBy('timestamp', 'desc'),
          limit(20)
        );
        const snap = await getDocs(q);
        const reportData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as PriceReport));

        const enriched = await Promise.all(reportData.map(async (report) => {
          const productSnap = await getDocs(query(collection(db, 'products'), where('barcode', '==', report.productId)));
          const storeSnap = await getDocs(query(collection(db, 'stores'), where('__name__', '==', report.storeId)));
          return {
            ...report,
            product: productSnap.docs[0]?.data() as Product,
            store: storeSnap.docs[0]?.data() as StoreType
          };
        }));
        setReports(enriched);
      } catch (error) {
        console.error('Error fetching activity:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchActivity();
  }, [user]);

  if (authLoading || (user && loading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 text-center">
        <div className="mb-4 rounded-full bg-blue-100 p-4 text-blue-600">
          <User className="h-12 w-12" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Sign in to view your profile</h2>
        <p className="mt-2 text-gray-500">Track your contributions and reputation score.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Profile Header */}
      <div className="bg-white px-4 pt-8 pb-24 shadow-sm">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
            <div className="relative">
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt="Profile" className="h-32 w-32 rounded-3xl border-4 border-white object-cover shadow-xl" />
              ) : (
                <div className="flex h-32 w-32 items-center justify-center rounded-3xl bg-blue-100 text-blue-600 shadow-xl">
                  <User className="h-16 w-16" />
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-lg">
                <Award className="h-6 w-6" />
              </div>
            </div>

            <div className="flex-1 text-center md:text-left">
              <h1 className="text-3xl font-black text-gray-900">{profile?.displayName}</h1>
              <p className="text-gray-500">{profile?.email}</p>
              
              <div className="mt-6 flex flex-wrap justify-center gap-4 md:justify-start">
                <div className="rounded-2xl bg-blue-50 px-6 py-3 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Reputation</p>
                  <p className="text-2xl font-black text-blue-700">{profile?.reputation || 0}</p>
                </div>
                <div className="rounded-2xl bg-green-50 px-6 py-3 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-green-600">Reports</p>
                  <p className="text-2xl font-black text-green-700">{reports.length}</p>
                </div>
                <div className="rounded-2xl bg-orange-50 px-6 py-3 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-orange-600">Joined</p>
                  <p className="text-lg font-black text-orange-700">
                    {profile?.joinedAt ? new Date(profile.joinedAt.toDate()).toLocaleDateString() : 'Recently'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Section */}
      <div className="mx-auto -mt-12 max-w-4xl px-4">
        <div className="rounded-3xl bg-white p-6 shadow-xl">
          <div className="mb-8 flex gap-4 border-b pb-4">
            <button
              onClick={() => setActiveTab('activity')}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-sm font-bold transition-colors",
                activeTab === 'activity' ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-400 hover:text-gray-600"
              )}
            >
              <History className="h-4 w-4" /> Recent Activity
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-sm font-bold transition-colors",
                activeTab === 'stats' ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-400 hover:text-gray-600"
              )}
            >
              <Award className="h-4 w-4" /> Achievements
            </button>
          </div>

          {activeTab === 'activity' ? (
            <div className="space-y-4">
              {reports.length === 0 ? (
                <div className="py-12 text-center">
                  <Package className="mx-auto h-12 w-12 text-gray-200" />
                  <p className="mt-4 text-gray-500">No activity yet. Start scanning products to earn reputation!</p>
                </div>
              ) : (
                reports.map((report) => (
                  <div key={report.id} className="flex items-center gap-4 rounded-2xl border border-gray-100 p-4 transition-colors hover:bg-gray-50">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Tag className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-gray-900">{report.product?.name || 'Unknown Product'}</p>
                        <p className="text-lg font-black text-blue-600">${report.price.toFixed(2)}</p>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Store className="h-3 w-3" /> {report.store?.name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {new Date(report.timestamp.toDate()).toLocaleDateString()}
                        </span>
                        {report.isOffer && (
                          <span className="rounded-full bg-orange-100 px-2 py-0.5 font-bold text-orange-600">OFFER</span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-300" />
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AchievementCard 
                title="Early Adopter" 
                description="Joined during the first month of PriceWise." 
                unlocked={true} 
              />
              <AchievementCard 
                title="Price Scout" 
                description="Reported 10+ prices in different stores." 
                unlocked={reports.length >= 10} 
              />
              <AchievementCard 
                title="Deal Hunter" 
                description="Reported 5+ special offers." 
                unlocked={reports.filter(r => r.isOffer).length >= 5} 
              />
              <AchievementCard 
                title="Reputable Member" 
                description="Reached 100 reputation points." 
                unlocked={(profile?.reputation || 0) >= 100} 
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AchievementCard({ title, description, unlocked }: { title: string, description: string, unlocked: boolean }) {
  return (
    <div className={cn(
      "flex items-center gap-4 rounded-2xl border p-4 transition-all",
      unlocked ? "bg-white border-blue-100 shadow-sm" : "bg-gray-50 border-gray-100 opacity-60"
    )}>
      <div className={cn(
        "flex h-12 w-12 items-center justify-center rounded-xl",
        unlocked ? "bg-blue-600 text-white shadow-lg" : "bg-gray-200 text-gray-400"
      )}>
        <Award className="h-6 w-6" />
      </div>
      <div>
        <p className="font-bold text-gray-900">{title}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
    </div>
  );
}
