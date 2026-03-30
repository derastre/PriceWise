import React, { useState, useEffect } from 'react';
import { db, storage, auth } from '../firebase';
import { doc, getDoc, setDoc, addDoc, collection, serverTimestamp, Timestamp, getDocs, increment, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Camera, Store, Tag, Calendar, Check, Loader2, X } from 'lucide-react';
import { Product, Store as StoreType, PriceReport } from '../types';
import { cn } from '../lib/utils';

interface ProductFormProps {
  barcode: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function ProductForm({ barcode, onSuccess, onCancel }: ProductFormProps) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [stores, setStores] = useState<StoreType[]>([]);
  const [newStore, setNewStore] = useState(false);
  
  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  
  const [storeId, setStoreId] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeLocation, setStoreLocation] = useState('');
  const [storeType, setStoreType] = useState('Supermarket');
  
  const [price, setPrice] = useState('');
  const [isOffer, setIsOffer] = useState(false);
  const [offerEndDate, setOfferEndDate] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        const productDoc = await getDoc(doc(db, 'products', barcode));
        if (productDoc.exists()) {
          setProduct(productDoc.data() as Product);
          setName(productDoc.data().name);
        }
        
        const storesSnapshot = await getDoc(doc(db, 'metadata', 'stores')); // This is a simplified way to get stores, better to use a collection
        // For now, let's just fetch from stores collection
        const storesSnap = await getDocs(collection(db, 'stores'));
        setStores(storesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as StoreType)));
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [barcode]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    setSubmitting(true);
    try {
      let finalStoreId = storeId;
      
      // 1. Handle New Store
      if (newStore) {
        const storeRef = await addDoc(collection(db, 'stores'), {
          name: storeName,
          location: storeLocation,
          type: storeType,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
        finalStoreId = storeRef.id;
      }
      
      if (!finalStoreId) throw new Error('Please select or create a store');

      // 2. Handle Product Image
      let photoUrl = product?.photoUrl || '';
      if (photo) {
        const photoRef = ref(storage, `products/${barcode}/${Date.now()}_${photo.name}`);
        await uploadBytes(photoRef, photo);
        photoUrl = await getDownloadURL(photoRef);
      }

      // 3. Create/Update Product
      if (!product) {
        await setDoc(doc(db, 'products', barcode), {
          barcode,
          name,
          description,
          category,
          photoUrl,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      }

      // 4. Create Price Report
      await addDoc(collection(db, 'priceReports'), {
        productId: barcode,
        storeId: finalStoreId,
        price: parseFloat(price),
        isOffer,
        offerEndDate: offerEndDate ? Timestamp.fromDate(new Date(offerEndDate)) : null,
        reportedBy: auth.currentUser.uid,
        timestamp: serverTimestamp(),
      });

      // 5. Update Reputation
      const points = product ? 5 : 15; // 15 for new product (10 for product + 5 for report), 5 for just report
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        reputation: increment(points)
      });

      onSuccess();
    } catch (error) {
      console.error('Error submitting form:', error);
      alert('Error submitting form. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl bg-white shadow-xl">
      <div className="flex items-center justify-between border-b p-6">
        <h2 className="text-xl font-bold text-gray-900">
          {product ? 'Update Price' : 'New Product Found'}
        </h2>
        <button onClick={onCancel} className="rounded-full p-1 hover:bg-gray-100">
          <X className="h-6 w-6 text-gray-500" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        {/* Product Info Section */}
        <section className="space-y-4">
          <h3 className="flex items-center gap-2 font-semibold text-gray-700">
            <Tag className="h-4 w-4" /> Product Details
          </h3>
          
          {!product && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Product Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    placeholder="e.g. Coca Cola 2L"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Category</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    placeholder="e.g. Beverages"
                  />
                </div>
              </div>
              
              <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-4">
                {photoPreview ? (
                  <div className="relative h-32 w-32 overflow-hidden rounded-lg">
                    <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                      className="absolute right-1 top-1 rounded-full bg-red-500 p-1 text-white shadow-sm"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center gap-2 text-gray-500 hover:text-blue-600">
                    <Camera className="h-8 w-8" />
                    <span className="text-xs font-medium">Add Photo</span>
                    <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                  </label>
                )}
              </div>
            </div>
          )}
          
          {product && (
            <div className="flex items-center gap-4 rounded-lg bg-gray-50 p-4">
              {product.photoUrl && (
                <img src={product.photoUrl} alt={product.name} className="h-16 w-16 rounded-lg object-cover" />
              )}
              <div>
                <p className="font-bold text-gray-900">{product.name}</p>
                <p className="text-sm text-gray-500">Barcode: {barcode}</p>
              </div>
            </div>
          )}
        </section>

        {/* Store Section */}
        <section className="space-y-4">
          <h3 className="flex items-center gap-2 font-semibold text-gray-700">
            <Store className="h-4 w-4" /> Store Information
          </h3>
          
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setNewStore(false)}
              className={cn(
                "flex-1 rounded-lg border py-2 text-sm font-medium transition-colors",
                !newStore ? "border-blue-600 bg-blue-50 text-blue-600" : "border-gray-300 text-gray-500 hover:bg-gray-50"
              )}
            >
              Select Existing
            </button>
            <button
              type="button"
              onClick={() => setNewStore(true)}
              className={cn(
                "flex-1 rounded-lg border py-2 text-sm font-medium transition-colors",
                newStore ? "border-blue-600 bg-blue-50 text-blue-600" : "border-gray-300 text-gray-500 hover:bg-gray-50"
              )}
            >
              Add New Store
            </button>
          </div>

          {newStore ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Store Name</label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Store Type</label>
                <select
                  value={storeType}
                  onChange={(e) => setStoreType(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option>Supermarket</option>
                  <option>Convenience Store</option>
                  <option>Pharmacy</option>
                  <option>Department Store</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Location / Address</label>
                <input
                  type="text"
                  required
                  value={storeLocation}
                  onChange={(e) => setStoreLocation(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
            </div>
          ) : (
            <select
              required
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            >
              <option value="">Select a store...</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name} - {s.location}</option>
              ))}
            </select>
          )}
        </section>

        {/* Price Section */}
        <section className="space-y-4">
          <h3 className="flex items-center gap-2 font-semibold text-gray-700">
            <Check className="h-4 w-4" /> Price Report
          </h3>
          
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Current Price ($)</label>
              <input
                type="number"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                placeholder="0.00"
              />
            </div>
            
            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isOffer}
                  onChange={(e) => setIsOffer(e.target.checked)}
                  className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">This is a special offer</span>
              </label>
            </div>
            
            {isOffer && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Offer Valid Until</label>
                <div className="relative mt-1">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="date"
                    value={offerEndDate}
                    onChange={(e) => setOfferEndDate(e.target.value)}
                    className="block w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg border border-gray-300 py-3 font-semibold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" /> Submitting...
              </span>
            ) : (
              'Submit Report'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
