import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, orderBy, limit, getDocs, Timestamp } from 'firebase/firestore';
import { Search, Scan, Tag, Store, TrendingDown, Clock, ChevronRight, Loader2 } from 'lucide-react';
import { Product, PriceReport, Store as StoreType } from '../types';
import { cn } from '../lib/utils';
import { BarcodeScanner } from '../components/BarcodeScanner';
import { ProductForm } from '../components/ProductForm';
import { useAuth } from '../contexts/AuthContext';

export function Home() {
  const { user, login } = useAuth();
  const [scanning, setScanning] = useState(false);
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
  const [offers, setOffers] = useState<(PriceReport & { product?: Product, store?: StoreType })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ products: Product[], stores: StoreType[] }>({ products: [], stores: [] });
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim().length > 2) {
        setSearching(true);
        try {
          const productSnap = await getDocs(query(
            collection(db, 'products'),
            where('name', '>=', searchQuery),
            where('name', '<=', searchQuery + '\uf8ff'),
            limit(5)
          ));
          const storeSnap = await getDocs(query(
            collection(db, 'stores'),
            where('name', '>=', searchQuery),
            where('name', '<=', searchQuery + '\uf8ff'),
            limit(5)
          ));
          
          setSearchResults({
            products: productSnap.docs.map(doc => doc.data() as Product),
            stores: storeSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as StoreType))
          });
        } catch (error) {
          console.error('Search error:', error);
        } finally {
          setSearching(false);
        }
      } else {
        setSearchResults({ products: [], stores: [] });
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  useEffect(() => {
    async function fetchOffers() {
      try {
        const q = query(
          collection(db, 'priceReports'),
          where('isOffer', '==', true),
          orderBy('timestamp', 'desc'),
          limit(10)
        );
        const snap = await getDocs(q);
        const reports = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as PriceReport));
        
        // Fetch products and stores for these reports
        const enrichedReports = await Promise.all(reports.map(async (report) => {
          const productDoc = await getDocs(query(collection(db, 'products'), where('barcode', '==', report.productId)));
          const storeDoc = await getDocs(query(collection(db, 'stores'), where('__name__', '==', report.storeId)));
          
          return {
            ...report,
            product: productDoc.docs[0]?.data() as Product,
            store: storeDoc.docs[0]?.data() as StoreType
          };
        }));
        
        setOffers(enrichedReports);
      } catch (error) {
        console.error('Error fetching offers:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchOffers();
  }, []);

  const handleScan = (barcode: string) => {
    if (!user) {
      setScanning(false);
      login();
      return;
    }
    setScannedBarcode(barcode);
    setScanning(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 px-4 py-4 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-blue-600 p-2 text-white shadow-lg">
              <TrendingDown className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">PriceWise</h1>
          </div>
          
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search products or stores..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-gray-200 bg-gray-100 py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
            />
            
            {/* Search Results Dropdown */}
            {searchQuery.trim().length > 2 && (
              <div className="absolute top-full left-0 right-0 mt-2 max-h-96 overflow-y-auto rounded-2xl border bg-white p-2 shadow-2xl">
                {searching ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {searchResults.products.length > 0 && (
                      <div>
                        <h5 className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Products</h5>
                        {searchResults.products.map(p => (
                          <button
                            key={p.barcode}
                            onClick={() => { setScannedBarcode(p.barcode); setSearchQuery(''); }}
                            className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-gray-50"
                          >
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                              <Tag className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="font-bold text-gray-900">{p.name}</p>
                              <p className="text-xs text-gray-500">{p.category}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    
                    {searchResults.stores.length > 0 && (
                      <div>
                        <h5 className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Stores</h5>
                        {searchResults.stores.map(s => (
                          <div key={s.id} className="flex items-center gap-3 rounded-xl p-3 hover:bg-gray-50">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
                              <Store className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="font-bold text-gray-900">{s.name}</p>
                              <p className="text-xs text-gray-500">{s.location}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {searchResults.products.length === 0 && searchResults.stores.length === 0 && (
                      <div className="py-8 text-center text-sm text-gray-500">No results found</div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-10">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-8 text-white shadow-2xl">
          <div className="relative z-10 max-w-lg space-y-4">
            <h2 className="text-3xl font-extrabold leading-tight">
              Compare Prices, <br />
              <span className="text-blue-200">Save More Money.</span>
            </h2>
            <p className="text-blue-100 opacity-90">
              Join our community of smart shoppers. Scan barcodes, report prices, and find the best deals near you.
            </p>
            <button
              onClick={() => setScanning(true)}
              className="flex items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-blue-600 shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <Scan className="h-5 w-5" />
              Start Scanning
            </button>
          </div>
          <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"></div>
          <div className="absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl"></div>
        </section>

        {/* Offers Wallboard */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-xl font-bold text-gray-900">
              <Tag className="h-6 w-6 text-orange-500" />
              Hot Offers Near You
            </h3>
            <button className="text-sm font-semibold text-blue-600 hover:underline">View All</button>
          </div>

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {offers.map((offer) => (
                <div key={offer.id} className="group relative overflow-hidden rounded-2xl bg-white p-4 shadow-md transition-all hover:shadow-xl">
                  <div className="relative h-40 w-full overflow-hidden rounded-xl bg-gray-100">
                    {offer.product?.photoUrl ? (
                      <img src={offer.product.photoUrl} alt={offer.product.name} className="h-full w-full object-cover transition-transform group-hover:scale-110" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-400">
                        <Tag className="h-12 w-12 opacity-20" />
                      </div>
                    )}
                    <div className="absolute left-2 top-2 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
                      OFFER
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <h4 className="line-clamp-1 font-bold text-gray-900">{offer.product?.name || 'Unknown Product'}</h4>
                    <div className="flex items-center justify-between">
                      <p className="text-2xl font-black text-blue-600">${offer.price.toFixed(2)}</p>
                      {offer.offerEndDate && (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-orange-600 uppercase tracking-wider">
                          <Clock className="h-3 w-3" />
                          Ends {new Date(offer.offerEndDate.toDate()).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Store className="h-4 w-4" />
                      <span className="line-clamp-1">{offer.store?.name || 'Unknown Store'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Floating Action Button */}
      <button
        onClick={() => setScanning(true)}
        className="fixed bottom-6 right-6 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-white shadow-2xl transition-transform hover:scale-110 active:scale-95 md:hidden"
      >
        <Scan className="h-8 w-8" />
      </button>

      {/* Modals */}
      {scanning && (
        <BarcodeScanner
          onScan={handleScan}
          onClose={() => setScanning(false)}
        />
      )}

      {scannedBarcode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-2xl">
            <ProductForm
              barcode={scannedBarcode}
              onSuccess={() => {
                setScannedBarcode(null);
                // Refresh offers or show success
              }}
              onCancel={() => setScannedBarcode(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
