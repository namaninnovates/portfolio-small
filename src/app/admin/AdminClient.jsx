'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { createWork, updateWork, deleteWork, getUploadPresignedUrl, updateWorksOrder } from '@/app/actions/workActions'
import { logoutAction } from '@/app/actions/authActions'
import { deleteEnquiry } from '@/app/actions/enquiryActions'
import { resendOrderEmailAction } from '@/app/actions/orderActions'

export default function AdminClient({
  initialWorks,
  initialEnquiries = [],
  initialOrders = [],
  promos = [],
  initialStoreViews = [],
  storeViewStats = { totalViews: 0, uniqueVisitors: 0 },
}) {
  const [works, setWorks] = useState(initialWorks)
  const [enquiries, setEnquiries] = useState(initialEnquiries)
  const [ordersList, setOrdersList] = useState(initialOrders)
  const [storeViews] = useState(initialStoreViews)
  const [activeTab, setActiveTab] = useState('works')
  const [orderSubTab, setOrderSubTab] = useState('purchases')
  const [resendingOrderId, setResendingOrderId] = useState(null)
  const [editingWork, setEditingWork] = useState(null)
  const [isPending, setIsPending] = useState(false)
  const [isWidgetLoading, setIsWidgetLoading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({ active: false, percent: 0, loadedMB: 0, totalMB: 0 })
  const [uploadedMedia, setUploadedMedia] = useState(null)
  const [videoTrim, setVideoTrim] = useState({ start: 0, end: 0 })
  const fileInputRef = useRef(null)

  const [formState, setFormState] = useState({
    title: '', description: '', tags: '', tools: '', projectUrl: '', liveUrl: ''
  })
  const [mediaPos, setMediaPos] = useState({ x: 50, y: 50, scale: 100 })

  useEffect(() => {
    if (editingWork) {
      setFormState({
        title: editingWork.title || '',
        description: editingWork.description || '',
        tags: editingWork.tags || '',
        tools: editingWork.tools || '',
        projectUrl: editingWork.projectUrl || '',
        liveUrl: editingWork.liveUrl || ''
      });
      if (editingWork.imageUrl && editingWork.imageUrl.includes('#pos=')) {
        const [x, y, scale] = editingWork.imageUrl.split('#pos=')[1].split(',');
        setMediaPos({ x: parseInt(x) || 50, y: parseInt(y) || 50, scale: parseInt(scale) || 100 });
      } else {
        setMediaPos({ x: 50, y: 50, scale: 100 });
      }
    } else {
      setFormState({ title: '', description: '', tags: '', tools: '', projectUrl: '', liveUrl: '' });
      setMediaPos({ x: 50, y: 50, scale: 100 });
      setUploadedMedia(null);
    }
  }, [editingWork])

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 100000000) {
      alert("File size exceeds 100MB limit.");
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    
    try {
      setIsWidgetLoading(true);
      const { success, signedUrl, publicUrl, error } = await getUploadPresignedUrl(file.name, file.type);
      
      if (!success) {
        alert(error || 'Failed to initialize upload.');
        setIsWidgetLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      
      setUploadProgress({ active: true, percent: 0, loadedMB: 0, totalMB: (file.size / (1024 * 1024)).toFixed(2) });
      
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', signedUrl, true);
      xhr.setRequestHeader('Content-Type', file.type);
      
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          const loadedMB = (e.loaded / (1024 * 1024)).toFixed(2);
          setUploadProgress(prev => ({ ...prev, percent, loadedMB }));
        }
      };
      
      xhr.onload = () => {
        if (xhr.status === 200) {
          const isVideo = file.type.startsWith('video/');
          setUploadedMedia({
            url: publicUrl,
            type: isVideo ? 'video' : 'image',
            duration: 0
          });
          
          if (isVideo) {
            const videoElement = document.createElement('video');
            videoElement.preload = 'metadata';
            videoElement.onloadedmetadata = () => {
              setUploadedMedia(prev => ({ ...prev, duration: videoElement.duration }));
              setVideoTrim({ start: 0, end: videoElement.duration });
            };
            videoElement.src = URL.createObjectURL(file);
          }
          
          setUploadProgress({ active: false, percent: 100, loadedMB: 0, totalMB: 0 });
        } else {
          alert('Upload failed: ' + xhr.statusText);
          setUploadProgress({ active: false, percent: 0, loadedMB: 0, totalMB: 0 });
        }
        setIsWidgetLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      };
      
      xhr.onerror = () => {
        alert('Upload error occurred');
        setUploadProgress({ active: false, percent: 0, loadedMB: 0, totalMB: 0 });
        setIsWidgetLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      };
      
      xhr.send(file);
    } catch (err) {
      alert('Upload process failed.');
      console.error(err);
      setIsWidgetLoading(false);
      setUploadProgress({ active: false, percent: 0, loadedMB: 0, totalMB: 0 });
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  const handleAddTag = (tag) => {
    const current = formState.tags;
    const tags = current.split(',').map(t => t.trim()).filter(Boolean);
    if (!tags.includes(tag)) {
      setFormState({ ...formState, tags: tags.length ? `${current}, ${tag}` : tag });
    }
  }

  const handleAddTool = (tool) => {
    const current = formState.tools;
    const tools = current.split(',').map(t => t.trim()).filter(Boolean);
    if (!tools.includes(tool)) {
      setFormState({ ...formState, tools: tools.length ? `${current}, ${tool}` : tool });
    }
  }

  const PRESET_TAGS = [
    { label: 'UI/UX', color: '#ff99cc', text: '#000' },
    { label: 'Web Design', color: '#99ccff', text: '#000' },
    { label: 'Branding', color: '#ffcc99', text: '#000' },
    { label: 'Development', color: '#ccff99', text: '#000' },
    { label: 'Video Editing', color: '#c4b5fd', text: '#000' },
    { label: 'Gen AI', color: '#fcd34d', text: '#000' },
  ]

  const PRESET_TOOLS = [
    { label: 'React', color: '#61dafb', text: '#000' },
    { label: 'Next.js', color: '#000000', text: '#fff' },
    { label: 'Tailwind', color: '#38bdf8', text: '#000' },
    { label: 'Figma', color: '#f24e1e', text: '#fff' },
    { label: 'After Effects', color: '#9999ff', text: '#000' },
    { label: 'Premiere Pro', color: '#ea77ff', text: '#000' },
    { label: 'Google Flow', color: '#ccff00', text: '#000' },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsPending(true)
    const form = e.target
    const formData = new FormData(form)
    
    try {
      let secureUrl = editingWork?.imageUrl?.split('#pos=')[0] || ''
      let mediaType = editingWork?.mediaType || 'image'

      if (uploadedMedia) {
        secureUrl = uploadedMedia.url;
        mediaType = uploadedMedia.type;

        if (mediaType === 'video') {
          if (videoTrim.start > 0 || (videoTrim.end > 0 && videoTrim.end < uploadedMedia.duration)) {
             secureUrl = `${secureUrl}#t=${videoTrim.start},${videoTrim.end || uploadedMedia.duration}`;
          }
        }
      }

      if (!secureUrl && !editingWork) {
         alert('Please upload media before saving.')
         setIsPending(false)
         return
      }

      // Append Position Hash
      const finalUrl = `${secureUrl}#pos=${mediaPos.x},${mediaPos.y},${mediaPos.scale}`

      // Overwrite the file with the string URL so Server Action doesn't crash
      formData.set('imageUrl', finalUrl)
      formData.set('mediaType', mediaType)
      
      // Update form values with current state to ensure accuracy
      formData.set('title', formState.title)
      formData.set('description', formState.description)
      formData.set('tags', formState.tags)
      formData.set('tools', formState.tools)
      formData.set('projectUrl', formState.projectUrl)
      formData.set('liveUrl', formState.liveUrl)

      let result;
      if (editingWork) {
        result = await updateWork(editingWork.id, formData)
      } else {
        result = await createWork(formData)
      }

      if (result?.error) {
        throw new Error(result.error)
      }
      
      window.location.reload() 
    } catch (error) {
      console.error(error)
      alert(error.message || 'Failed to upload file or save work.')
      setIsPending(false)
      setUploadProgress({ active: false, percent: 0, loadedMB: 0, totalMB: 0 })
    }
  }

  const handleDelete = async (id) => {
    if (confirm('Are you sure you want to delete this work?')) {
      await deleteWork(id)
      window.location.reload()
    }
  }

  const handleDeleteEnquiry = async (id) => {
    if (confirm('Are you sure you want to delete this enquiry?')) {
      await deleteEnquiry(id)
      window.location.reload()
    }
  }

  const handleMoveUp = async (index) => {
    if (index === 0) return;
    const newWorks = [...works];
    const temp = newWorks[index - 1];
    newWorks[index - 1] = newWorks[index];
    newWorks[index] = temp;
    setWorks(newWorks);
    await updateWorksOrder(newWorks.map(w => w.id));
  }

  const handleMoveDown = async (index) => {
    if (index === works.length - 1) return;
    const newWorks = [...works];
    const temp = newWorks[index + 1];
    newWorks[index + 1] = newWorks[index];
    newWorks[index] = temp;
    setWorks(newWorks);
    await updateWorksOrder(newWorks.map(w => w.id));
  }

  const handleLogout = async () => {
    await logoutAction()
  }

  const handleResendEmail = async (orderId) => {
    setResendingOrderId(orderId)
    try {
      const res = await resendOrderEmailAction(orderId)
      if (res?.error) {
        alert(res.error)
      } else if (res?.order) {
        setOrdersList((prev) => prev.map((o) => (o.id === orderId ? res.order : o)))
      }
    } catch (err) {
      alert('Failed to resend email: ' + (err.message || 'Unknown error'))
    } finally {
      setResendingOrderId(null)
    }
  }

  const paidOrders = ordersList.filter((o) => o.status === 'paid')
  const totalRevenue = paidOrders.reduce((acc, o) => acc + Math.round((o.amount || 0) / 100), 0)
  const emailsSentCount = paidOrders.filter(
    (o) => o.emailStatus === 'sent' || o.emailStatus === 'sent_link_only'
  ).length
  const conversionRate =
    storeViewStats.uniqueVisitors > 0
      ? ((paidOrders.length / storeViewStats.uniqueVisitors) * 100).toFixed(1)
      : '0.0'

  const previewUrl = uploadedMedia?.url || editingWork?.imageUrl?.split('#pos=')[0] || '';
  const previewMediaType = uploadedMedia?.type || editingWork?.mediaType || 'image';
  
  let finalPreviewUrl = previewUrl;
  if (uploadedMedia && uploadedMedia.type === 'video' && videoTrim) {
    if (videoTrim.start > 0 || (videoTrim.end > 0 && videoTrim.end < uploadedMedia.duration)) {
      finalPreviewUrl = `${previewUrl}#t=${videoTrim.start},${videoTrim.end || uploadedMedia.duration}`;
    }
  }

  const showPreview = activeTab === 'works' && (editingWork || uploadedMedia || formState.title.length > 0);

  return (
    <div className="min-h-screen bg-surface-container-low p-4 md:p-8">
      <header className="flex flex-wrap justify-between items-center gap-4 mb-8 border-b-4 border-on-background pb-4">
        <h1 className="font-headline-lg text-headline-lg uppercase">Admin Dashboard</h1>
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={() => setActiveTab('works')}
            className={`px-4 py-2 font-label-mono text-label-mono uppercase border-4 border-on-background transition-all ${activeTab === 'works' ? 'bg-primary text-on-primary shadow-[4px_4px_0_0_#000] -translate-y-1' : 'bg-surface-variant text-on-background hover:bg-primary hover:text-on-primary'}`}
          >
            Works
          </button>
          <button 
            onClick={() => setActiveTab('enquiries')}
            className={`px-4 py-2 font-label-mono text-label-mono uppercase border-4 border-on-background transition-all ${activeTab === 'enquiries' ? 'bg-primary text-on-primary shadow-[4px_4px_0_0_#000] -translate-y-1' : 'bg-surface-variant text-on-background hover:bg-primary hover:text-on-primary'}`}
          >
            Enquiries
          </button>
          <button 
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 font-label-mono text-label-mono uppercase border-4 border-on-background transition-all ${activeTab === 'orders' ? 'bg-primary text-on-primary shadow-[4px_4px_0_0_#000] -translate-y-1' : 'bg-surface-variant text-on-background hover:bg-primary hover:text-on-primary'}`}
          >
            Store &amp; Orders ({paidOrders.length})
          </button>
          <Link
            href="/admin/qr-scans"
            className="px-4 py-2 font-label-mono text-label-mono uppercase border-4 border-on-background transition-all bg-surface-variant text-on-background hover:bg-primary hover:text-on-primary"
          >
            QR Scans
          </Link>
        </div>
        <button 
          onClick={handleLogout}
          className="bg-error text-on-error border-4 border-on-background px-4 py-2 font-label-mono text-label-mono uppercase hover:-translate-y-1 hover:shadow-[4px_4px_0_0_#000] transition-all"
        >
          Logout
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Section */}
        <div className={activeTab === 'works' ? 'lg:col-span-1' : 'hidden'}>
          <div className="bg-background border-4 border-on-background neo-shadow p-6 sticky top-8">
            <h2 className="font-headline-md uppercase mb-6 flex justify-between items-center">
              {editingWork ? 'Edit Work' : 'Add New Work'}
              {(editingWork || uploadedMedia || formState.title || formState.description || formState.tags || formState.tools || formState.projectUrl || formState.liveUrl) && (
                <button 
                  type="button" 
                  onClick={() => { setEditingWork(null); setUploadedMedia(null); setFormState({ title: '', description: '', tags: '', tools: '', projectUrl: '', liveUrl: '' }); setMediaPos({ x: 50, y: 50, scale: 100 }); }}
                  className="text-sm font-label-mono text-label-mono bg-surface-variant px-2 py-1 border-2 border-on-background hover:bg-on-background hover:text-background"
                >
                  {editingWork ? 'Cancel Edit' : 'Clear Form'}
                </button>
              )}
            </h2>
            
            <form key={editingWork ? editingWork.id : 'new'} onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-label-mono text-label-mono uppercase mb-1">Title</label>
                  <input 
                    type="text" name="title" value={formState.title} onChange={(e) => setFormState({...formState, title: e.target.value})} required
                    className="w-full bg-surface-variant border-4 border-on-background p-2 font-body-md text-body-md focus:outline-none focus:border-cobalt"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-label-mono text-label-mono uppercase mb-1">Description</label>
                  <textarea 
                    name="description" value={formState.description} onChange={(e) => setFormState({...formState, description: e.target.value})} required rows={2}
                    className="w-full bg-surface-variant border-4 border-on-background p-2 font-body-md text-body-md focus:outline-none focus:border-cobalt"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-label-mono text-label-mono uppercase mb-1">Media (Image/Video, Max 100MB)</label>
                  
                  {editingWork && editingWork.imageUrl && !uploadedMedia && (
                    <div className="mb-2 flex gap-4 items-center p-2 border-2 border-on-background bg-surface-variant">
                      <div className="w-24 h-24 border-2 border-on-background overflow-hidden relative bg-background shrink-0">
                        {editingWork.mediaType === 'video' ? (
                           <video src={editingWork.imageUrl.split('#pos=')[0]} className="w-full h-full object-cover" controls />
                        ) : (
                           <img src={editingWork.imageUrl.split('#pos=')[0]} alt="Current" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <p className="text-xs text-on-surface-variant font-label-mono uppercase">Current Media</p>
                    </div>
                  )}

                  {uploadedMedia && (
                    <div className="mb-2 flex gap-4 items-center p-2 border-2 border-on-background bg-primary-container">
                      <div className="w-24 h-24 border-2 border-on-background overflow-hidden relative bg-background shrink-0">
                        {uploadedMedia.type === 'video' ? (
                           <video src={uploadedMedia.url} className="w-full h-full object-cover" controls />
                        ) : (
                           <img src={uploadedMedia.url} alt="New" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <p className="text-xs text-on-background font-label-mono uppercase">New Media Selected</p>
                    </div>
                  )}

                  {uploadedMedia && uploadedMedia.type === 'video' && (
                    <div className="bg-surface-variant border-2 border-on-background p-3 mb-2 space-y-3">
                      <h4 className="font-label-mono text-label-mono uppercase text-cobalt flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">cut</span> Video Trimming Options
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="font-label-mono text-xs uppercase block mb-1">Start Time (s)</label>
                          <input type="number" step="0.1" min="0" max={videoTrim.end || uploadedMedia.duration} value={videoTrim.start} onChange={(e) => setVideoTrim({...videoTrim, start: parseFloat(e.target.value) || 0})} className="w-full border-2 border-on-background p-1.5 text-sm bg-background font-label-mono focus:outline-none focus:border-cobalt" />
                        </div>
                        <div>
                          <label className="font-label-mono text-xs uppercase block mb-1">End Time (s)</label>
                          <input type="number" step="0.1" min={videoTrim.start} max={uploadedMedia.duration} value={videoTrim.end} onChange={(e) => setVideoTrim({...videoTrim, end: parseFloat(e.target.value) || 0})} className="w-full border-2 border-on-background p-1.5 text-sm bg-background font-label-mono focus:outline-none focus:border-cobalt" />
                        </div>
                      </div>
                      <p className="text-[10px] text-on-surface-variant uppercase font-label-mono leading-tight">The video will be visually trimmed based on these values. Trimming is applied in the browser to maintain the original file quality.</p>
                    </div>
                  )}

                  {(previewUrl) && (
                    <div className="bg-surface border-2 border-on-background p-3 mb-2 space-y-3">
                      <h4 className="font-label-mono text-label-mono uppercase text-cobalt flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">open_with</span> Custom Framing (X/Y/Scale)
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="font-label-mono text-xs uppercase block mb-1">X Position (%)</label>
                          <input type="range" min="0" max="100" value={mediaPos.x} onChange={(e) => setMediaPos({...mediaPos, x: parseInt(e.target.value)})} className="w-full" />
                          <div className="text-right text-xs font-label-mono">{mediaPos.x}%</div>
                        </div>
                        <div>
                          <label className="font-label-mono text-xs uppercase block mb-1">Y Position (%)</label>
                          <input type="range" min="0" max="100" value={mediaPos.y} onChange={(e) => setMediaPos({...mediaPos, y: parseInt(e.target.value)})} className="w-full" />
                          <div className="text-right text-xs font-label-mono">{mediaPos.y}%</div>
                        </div>
                        <div className="col-span-2">
                          <label className="font-label-mono text-xs uppercase block mb-1">Scale (%)</label>
                          <input type="range" min="50" max="300" value={mediaPos.scale} onChange={(e) => setMediaPos({...mediaPos, scale: parseInt(e.target.value)})} className="w-full" />
                          <div className="text-right text-xs font-label-mono">{mediaPos.scale}%</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {uploadProgress.active && (
                    <div className="mb-2 bg-surface-variant border-2 border-on-background p-2">
                      <div className="flex justify-between font-label-mono text-[10px] uppercase mb-1">
                        <span>Uploading...</span>
                        <span>{uploadProgress.percent}% ({uploadProgress.loadedMB} / {uploadProgress.totalMB} MB)</span>
                      </div>
                      <div className="w-full bg-background h-2 border-2 border-on-background overflow-hidden">
                        <div className="bg-cobalt h-full transition-all" style={{ width: `${uploadProgress.percent}%` }}></div>
                      </div>
                    </div>
                  )}

                  <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" accept="image/*,video/*" />
                  <button 
                    type="button" 
                    onClick={() => fileInputRef.current?.click()} 
                    disabled={isWidgetLoading || uploadProgress.active}
                    className="w-full bg-surface-variant text-on-background border-4 border-on-background p-2 font-label-mono text-label-mono uppercase hover:bg-cobalt hover:text-white transition-all text-left flex justify-between items-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>{isWidgetLoading || uploadProgress.active ? 'Uploading...' : (uploadedMedia || (editingWork && editingWork.imageUrl) ? 'Change Media (Trim/Crop)' : 'Upload Media (Trim/Crop)')}</span>
                    <span className="material-symbols-outlined">{isWidgetLoading || uploadProgress.active ? 'hourglass_empty' : 'upload'}</span>
                  </button>

                </div>
                
                {/* TAGS */}
                <div className="md:col-span-2">
                  <label className="block font-label-mono text-label-mono uppercase mb-1 flex justify-between">
                    <span>Tags</span>
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {PRESET_TAGS.map(tag => (
                      <button 
                        key={tag.label} type="button" onClick={() => handleAddTag(tag.label)}
                        className="border-2 border-on-background px-2 py-0.5 font-label-mono text-xs hover:scale-105 transition-transform"
                        style={{ backgroundColor: tag.color, color: tag.text }}
                      >
                        + {tag.label}
                      </button>
                    ))}
                  </div>
                  <input 
                    type="text" name="tags" value={formState.tags} onChange={(e) => setFormState({...formState, tags: e.target.value})} required
                    placeholder="React, Next.js, Tailwind"
                    className="w-full bg-surface-variant border-4 border-on-background p-2 font-body-md text-body-md focus:outline-none focus:border-cobalt"
                  />
                </div>

                {/* TOOLS */}
                <div className="md:col-span-2">
                  <label className="block font-label-mono text-label-mono uppercase mb-1">Tools/Tech</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {PRESET_TOOLS.map(tool => (
                      <button 
                        key={tool.label} type="button" onClick={() => handleAddTool(tool.label)}
                        className="border-2 border-on-background px-2 py-0.5 font-label-mono text-xs hover:scale-105 transition-transform"
                        style={{ backgroundColor: tool.color, color: tool.text }}
                      >
                        + {tool.label}
                      </button>
                    ))}
                  </div>
                  <input 
                    type="text" name="tools" value={formState.tools} onChange={(e) => setFormState({...formState, tools: e.target.value})} required
                    placeholder="React, Tailwind"
                    className="w-full bg-surface-variant border-4 border-on-background p-2 font-body-md text-body-md focus:outline-none focus:border-cobalt"
                  />
                </div>

                <div>
                  <label className="block font-label-mono text-label-mono uppercase mb-1">Project URL</label>
                  <input 
                    type="url" name="projectUrl" value={formState.projectUrl} onChange={(e) => setFormState({...formState, projectUrl: e.target.value})}
                    className="w-full bg-surface-variant border-4 border-on-background p-2 font-body-md text-body-md focus:outline-none focus:border-cobalt"
                  />
                </div>
                <div>
                  <label className="block font-label-mono text-label-mono uppercase mb-1">Live URL</label>
                  <input 
                    type="url" name="liveUrl" value={formState.liveUrl} onChange={(e) => setFormState({...formState, liveUrl: e.target.value})}
                    className="w-full bg-surface-variant border-4 border-on-background p-2 font-body-md text-body-md focus:outline-none focus:border-cobalt"
                  />
                </div>
              </div>

              <button 
                type="submit" disabled={isPending}
                className="w-full mt-2 bg-cobalt text-on-primary font-label-mono text-label-mono uppercase border-4 border-on-background p-2 hover:-translate-y-1 hover:shadow-[4px_4px_0_0_#000] transition-all disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
              >
                {isPending ? 'Saving...' : (editingWork ? 'Update Work' : 'Save Work')}
              </button>
            </form>
          </div>
        </div>

        {/* List Section / Live Preview */}
        <div className={`${activeTab === 'works' ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-4`}>
          {showPreview ? (
            <div className="sticky top-8">
              <h2 className="font-headline-md uppercase mb-6 flex items-center gap-2"><span className="material-symbols-outlined text-cobalt">visibility</span> Live Preview</h2>
              <div className="max-w-md">
                <article className="bg-background border-4 border-on-background neo-shadow neo-shadow-blue flex flex-col h-full group relative z-10 transition-all duration-300">
                  <div className="aspect-square border-b-4 border-on-background overflow-hidden relative bg-surface-variant p-6">
                    {previewUrl ? (
                      (() => {
                        const S = mediaPos.scale / 100;
                        const maxShift = ((S - 1) / 2) * 100;
                        const shiftX = ((50 - mediaPos.x) / 50) * maxShift;
                        const shiftY = ((50 - mediaPos.y) / 50) * maxShift;
                        const transform = `scale(${S}) translate(${shiftX}%, ${shiftY}%)`;

                        return (
                          <div className="w-full h-full border-2 border-on-background overflow-hidden relative bg-background flex items-center justify-center">
                            {previewMediaType === 'video' ? (
                              <video 
                                className="w-full h-full object-contain transition-all duration-300" 
                                src={finalPreviewUrl} 
                                style={{ transform }}
                                autoPlay muted loop playsInline 
                                onTimeUpdate={(e) => {
                                  if (uploadedMedia && uploadedMedia.type === 'video' && videoTrim) {
                                    if (videoTrim.end > 0 && e.target.currentTime >= videoTrim.end) {
                                      e.target.currentTime = videoTrim.start || 0;
                                      e.target.play().catch(err => console.error(err));
                                    }
                                  }
                                }}
                              />
                            ) : (
                              <img 
                                className="w-full h-full object-contain transition-all duration-300" 
                                alt={formState.title} 
                                src={finalPreviewUrl} 
                                style={{ transform }}
                              />
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="w-full h-full border-2 border-on-background bg-background flex items-center justify-center">
                        <span className="font-label-mono text-on-surface-variant uppercase">No Media Uploaded</span>
                      </div>
                    )}
                    {formState.liveUrl && (
                      <div className="absolute top-8 right-8 bg-primary-container border-2 border-on-background px-3 py-1 font-label-mono text-label-mono rotate-6 uppercase">
                        LIVE
                      </div>
                    )}
                  </div>
                  <div className="p-8 flex flex-col flex-grow bg-grid-pattern">
                    <h3 className="font-headline-md text-headline-md uppercase mb-2 group-hover:text-cobalt transition-colors">{formState.title || 'Work Title'}</h3>
                    <p className="font-body-md text-body-md mb-8">{formState.description || 'Description will appear here...'}</p>
                    <div className="mt-auto flex justify-between items-center border-t-4 border-on-background pt-6 border-dashed">
                      <div className="flex gap-2 flex-wrap max-w-[70%]">
                        {formState.tools ? formState.tools.split(',').filter(Boolean).map((tool, i) => (
                          <span key={i} className="bg-cobalt text-on-primary border-2 border-on-background px-2 py-1 font-label-mono text-[10px] uppercase flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px]">code</span>{tool.trim()}
                          </span>
                        )) : (
                          <span className="bg-surface-variant text-on-surface-variant border-2 border-on-background px-2 py-1 font-label-mono text-[10px] uppercase">
                            Tools Output
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          ) : activeTab === 'works' ? (
            <>
              <h2 className="font-headline-md uppercase mb-6">Current Works ({works.length})</h2>
              {works.length === 0 ? (
                <p className="bg-surface-variant p-4 border-4 border-on-background font-body-md text-on-surface-variant">
                  No works added yet. Use the form to add your first portfolio item.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {works.map((work, index) => {
                    const urlParts = work.imageUrl.split('#pos=');
                    const src = urlParts[0];
                    const [posX, posY, scale] = urlParts[1] ? urlParts[1].split(',') : ['50', '50', '100'];
                    const S = parseInt(scale) / 100;
                    const maxShift = ((S - 1) / 2) * 100;
                    const shiftX = ((50 - parseInt(posX)) / 50) * maxShift;
                    const shiftY = ((50 - parseInt(posY)) / 50) * maxShift;
                    const transform = `scale(${S}) translate(${shiftX}%, ${shiftY}%)`;

                    return (
                      <div key={work.id} className="bg-background border-4 border-on-background neo-shadow p-4 flex gap-4">
                        <div className="w-24 h-24 shrink-0 border-2 border-on-background bg-surface-variant overflow-hidden relative flex items-center justify-center">
                          {work.mediaType === 'video' ? (
                            <video src={src} className="w-full h-full object-contain" style={{ transform }} />
                          ) : (
                            <img src={src} alt={work.title} className="w-full h-full object-contain" style={{ transform }} />
                          )}
                        </div>
                      <div className="flex-grow flex flex-col justify-between">
                        <div>
                          <h3 className="font-headline-md text-sm uppercase mb-1">{work.title}</h3>
                          <p className="font-body-md text-xs line-clamp-2 mb-2">{work.description}</p>
                        </div>
                        <div className="flex gap-2">
                          <div className="flex flex-col gap-1 mr-2 border-r-2 border-on-background pr-2">
                            <button 
                              onClick={() => handleMoveUp(index)}
                              disabled={index === 0}
                              className="bg-surface-variant text-on-surface-variant border-2 border-on-background px-1 py-0.5 hover:bg-cobalt hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-surface-variant disabled:hover:text-on-surface-variant flex items-center justify-center"
                              title="Move Up"
                            >
                              <span className="material-symbols-outlined text-sm">arrow_upward</span>
                            </button>
                            <button 
                              onClick={() => handleMoveDown(index)}
                              disabled={index === works.length - 1}
                              className="bg-surface-variant text-on-surface-variant border-2 border-on-background px-1 py-0.5 hover:bg-cobalt hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-surface-variant disabled:hover:text-on-surface-variant flex items-center justify-center"
                              title="Move Down"
                            >
                              <span className="material-symbols-outlined text-sm">arrow_downward</span>
                            </button>
                          </div>
                          <button 
                            onClick={() => { setEditingWork(work); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                            className="bg-primary-container text-on-background border-2 border-on-background px-4 py-2 font-label-mono text-xs uppercase hover:bg-cobalt hover:text-white transition-colors"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDelete(work.id)}
                            className="bg-error text-white border-2 border-on-background px-4 py-2 font-label-mono text-xs uppercase hover:bg-red-700 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </>
          ) : activeTab === 'orders' ? (
            <div className="space-y-6">
              {/* Store Analytics Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-background border-4 border-on-background neo-shadow p-4">
                  <span className="font-label-mono text-[10px] uppercase text-on-surface-variant block mb-1">
                    STORE PAGE VIEWS
                  </span>
                  <span className="font-display-xl text-4xl text-on-background leading-none block">
                    {storeViewStats.totalViews}
                  </span>
                  <span className="font-label-mono text-[10px] text-cobalt mt-1 block">
                    {storeViewStats.uniqueVisitors} unique visitors
                  </span>
                </div>

                <div className="bg-primary-container border-4 border-on-background neo-shadow p-4">
                  <span className="font-label-mono text-[10px] uppercase text-on-background block mb-1">
                    TOTAL BOUGHT (PAID)
                  </span>
                  <span className="font-display-xl text-4xl text-on-background leading-none block">
                    {paidOrders.length}
                  </span>
                  <span className="font-label-mono text-[10px] text-on-background/80 mt-1 block">
                    {conversionRate}% conversion
                  </span>
                </div>

                <div className="bg-background border-4 border-on-background neo-shadow p-4">
                  <span className="font-label-mono text-[10px] uppercase text-on-surface-variant block mb-1">
                    STORE REVENUE
                  </span>
                  <span className="font-display-xl text-4xl text-secondary leading-none block">
                    ₹{totalRevenue}
                  </span>
                  <span className="font-label-mono text-[10px] text-on-surface-variant mt-1 block">
                    {ordersList.length} total checkout attempts
                  </span>
                </div>

                <div className="bg-background border-4 border-on-background neo-shadow p-4">
                  <span className="font-label-mono text-[10px] uppercase text-on-surface-variant block mb-1">
                    EMAILS DELIVERED
                  </span>
                  <span className="font-display-xl text-4xl text-primary leading-none block">
                    {emailsSentCount}
                  </span>
                  <span className="font-label-mono text-[10px] text-on-surface-variant mt-1 block">
                    out of {paidOrders.length} paid orders
                  </span>
                </div>

                {promos.map((promo) => (
                  <div key={promo.code} className="bg-background border-4 border-on-background neo-shadow p-4">
                    <span className="font-label-mono text-[10px] uppercase text-on-surface-variant block mb-1">
                      {promo.code} USED · {promo.discountPercent}%{promo.isPublic ? '' : ' · HIDDEN'}
                    </span>
                    <span className="font-display-xl text-4xl text-cobalt leading-none block">
                      {paidOrders.filter((o) => o.promoCode === promo.code).length}
                    </span>
                    <span className="font-label-mono text-[10px] text-on-surface-variant mt-1 block">
                      of {promo.maxUses} paid uses
                    </span>
                  </div>
                ))}
              </div>

              {/* Sub-tab Switcher: Purchases & Mail Logs vs Store Visitors */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-4 border-on-background pb-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderSubTab('purchases')}
                    className={`px-4 py-2 font-label-mono text-xs uppercase border-2 border-on-background transition-all cursor-pointer ${
                      orderSubTab === 'purchases'
                        ? 'bg-on-background text-primary-container'
                        : 'bg-background text-on-background hover:bg-primary-container'
                    }`}
                  >
                    Purchases &amp; Mail Details ({ordersList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderSubTab('visitors')}
                    className={`px-4 py-2 font-label-mono text-xs uppercase border-2 border-on-background transition-all cursor-pointer ${
                      orderSubTab === 'visitors'
                        ? 'bg-on-background text-primary-container'
                        : 'bg-background text-on-background hover:bg-primary-container'
                    }`}
                  >
                    Store Visitors ({storeViewStats.totalViews})
                  </button>
                </div>
              </div>

              {orderSubTab === 'purchases' ? (
                ordersList.length === 0 ? (
                  <p className="bg-surface-variant p-4 border-4 border-on-background font-body-md text-on-surface-variant">
                    No checkout orders recorded yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {ordersList.map((order) => {
                      const mailBadge =
                        order.emailStatus === 'sent'
                          ? { label: 'MAIL SENT (WITH .ZIP)', cls: 'bg-primary-container text-on-background border-on-background' }
                          : order.emailStatus === 'sent_link_only'
                          ? { label: 'MAIL SENT (LINK ONLY)', cls: 'bg-cobalt text-white border-on-background' }
                          : order.emailStatus === 'failed'
                          ? { label: 'MAIL FAILED', cls: 'bg-error text-white border-on-background' }
                          : order.emailStatus === 'skipped'
                          ? { label: 'MAIL SKIPPED', cls: 'bg-surface-variant text-on-surface-variant border-outline' }
                          : { label: 'MAIL PENDING', cls: 'bg-surface-variant text-on-surface-variant border-outline' };

                      return (
                        <div key={order.id} className="bg-background border-4 border-on-background neo-shadow p-4 md:p-5">
                          <div className="flex flex-wrap justify-between items-start gap-4 mb-4 pb-4 border-b-2 border-on-background border-dashed">
                            <div>
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="font-headline-md text-lg uppercase">
                                  {order.customerName || 'Buyer'}
                                </span>
                                <span
                                  className={`text-[10px] font-label-mono uppercase px-2 py-0.5 border-2 ${
                                    order.status === 'paid'
                                      ? 'bg-primary-container text-on-surface border-on-background'
                                      : 'bg-surface-variant text-on-surface-variant border-outline'
                                  }`}
                                >
                                  {order.status}
                                </span>
                                <span className={`text-[10px] font-label-mono uppercase px-2 py-0.5 border-2 ${mailBadge.cls}`}>
                                  {mailBadge.label}
                                </span>
                                {order.promoCode && (
                                  <span className="text-[10px] font-label-mono uppercase px-2 py-0.5 border-2 bg-cobalt text-white border-on-background">
                                    {order.promoCode}
                                  </span>
                                )}
                              </div>
                              <a href={`mailto:${order.customerEmail}`} className="font-body-md text-cobalt hover:underline block text-sm">
                                {order.customerEmail}
                              </a>
                              {order.customerPhone && (
                                <span className="font-label-mono text-xs text-on-surface-variant block mt-0.5">
                                  {order.customerPhone}
                                </span>
                              )}
                            </div>

                            <div className="text-right">
                              <span className="block font-display-xl text-2xl text-secondary leading-none">
                                ₹{Math.round(order.amount / 100)}
                              </span>
                              <span className="block font-label-mono text-[11px] text-on-surface-variant mt-1">
                                Downloads: {order.downloadCount}
                              </span>
                            </div>
                          </div>

                          {/* Razorpay & Mail Sent Details Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] font-label-mono text-on-surface-variant bg-surface-container-low p-3 border-2 border-on-background/20">
                            <div className="space-y-1">
                              <div>
                                <span className="text-outline">ORDER ID: </span>
                                <span className="select-all text-on-surface">{order.razorpayOrderId}</span>
                              </div>
                              <div>
                                <span className="text-outline">PAYMENT ID: </span>
                                <span className="select-all text-on-surface">{order.razorpayPaymentId || 'N/A'}</span>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div>
                                <span className="text-outline">MAIL SENT TO: </span>
                                <span className="text-on-surface">{order.customerEmail}</span>
                              </div>
                              <div>
                                <span className="text-outline">MAIL SENT AT: </span>
                                <span className="text-on-surface">
                                  {order.emailSentAt ? new Date(order.emailSentAt).toLocaleString() : 'Not sent yet'}
                                </span>
                              </div>
                              {order.emailMessageId && (
                                <div className="truncate">
                                  <span className="text-outline">SMTP MSG ID: </span>
                                  <span className="select-all text-on-surface">{order.emailMessageId}</span>
                                </div>
                              )}
                              {order.emailError && (
                                <div className="text-error">
                                  <span>MAIL ERROR: </span>
                                  <span>{order.emailError}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap justify-between items-center gap-3 text-xs font-label-mono text-on-surface-variant mt-3">
                            <span>Created: {new Date(order.createdAt).toLocaleString()}</span>
                            <div className="flex flex-wrap items-center gap-3">
                              {order.status === 'paid' && (
                                <button
                                  type="button"
                                  disabled={resendingOrderId === order.id}
                                  onClick={() => handleResendEmail(order.id)}
                                  className="bg-primary-container hover:bg-cobalt hover:text-white text-on-background border-2 border-on-background px-3 py-1 font-label-mono text-[10px] uppercase cursor-pointer transition-colors disabled:opacity-50"
                                >
                                  {resendingOrderId === order.id ? 'SENDING...' : 'RESEND EMAIL + .ZIP'}
                                </button>
                              )}
                              {order.downloadToken && (
                                <a
                                  href={`/api/download?token=${order.downloadToken}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-cobalt hover:underline uppercase text-xs"
                                >
                                  Download .ZIP
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                /* Store Visitors Log */
                storeViews.length === 0 ? (
                  <p className="bg-surface-variant p-4 border-4 border-on-background font-body-md text-on-surface-variant">
                    No store page views tracked yet. Visit /store to test view tracking.
                  </p>
                ) : (
                  <div className="bg-background border-4 border-on-background neo-shadow overflow-x-auto">
                    <table className="w-full text-left border-collapse font-label-mono text-xs">
                      <thead>
                        <tr className="bg-surface-container-high border-b-4 border-on-background uppercase text-[10px]">
                          <th className="p-3">Visitor ID</th>
                          <th className="p-3">Device</th>
                          <th className="p-3">Source / Referrer</th>
                          <th className="p-3">Location</th>
                          <th className="p-3">Viewed At</th>
                        </tr>
                      </thead>
                      <tbody>
                        {storeViews.map((view) => (
                          <tr key={view.id} className="border-b border-on-background/15 hover:bg-surface-container-low">
                            <td className="p-3 text-on-background">{view.visitorId}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 border border-on-background text-[10px] uppercase ${
                                  view.device === 'Mobile' ? 'bg-primary-container text-on-background' : 'bg-surface-variant text-on-background'
                                }`}
                              >
                                {view.device}
                              </span>
                            </td>
                            <td className="p-3 text-on-surface-variant max-w-[240px] truncate">
                              {view.referrer || 'Direct'}
                            </td>
                            <td className="p-3 text-on-surface-variant">{view.country || 'Local / Unknown'}</td>
                            <td className="p-3 text-on-surface-variant whitespace-nowrap">
                              {new Date(view.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </div>
          ) : (
            <>
              <h2 className="font-headline-md uppercase mb-6">Enquiries ({enquiries.length})</h2>
              {enquiries.length === 0 ? (
                <p className="bg-surface-variant p-4 border-4 border-on-background font-body-md text-on-surface-variant">
                  No enquiries received yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {enquiries.map(enquiry => (
                    <div key={enquiry.id} className="bg-background border-4 border-on-background neo-shadow p-4">
                      <div className="flex justify-between items-start mb-4 pb-4 border-b-2 border-on-background border-dashed">
                        <div>
                          <h3 className="font-headline-md text-lg uppercase">{enquiry.name}</h3>
                          <a href={`mailto:${enquiry.email}`} className="font-body-md text-cobalt hover:underline block">{enquiry.email}</a>
                          {enquiry.phone && <a href={`tel:${enquiry.phone}`} className="font-body-md text-on-surface-variant hover:underline block">{enquiry.phone}</a>}
                        </div>
                        <div className="text-right">
                          <span className="block font-label-mono text-xs uppercase bg-primary-container border-2 border-on-background px-2 py-1 mb-1">{enquiry.projectType}</span>
                          <span className="block font-label-mono text-xs uppercase bg-surface-variant border-2 border-on-background px-2 py-1">{enquiry.budget}</span>
                        </div>
                      </div>
                      <p className="font-body-md mb-4">{enquiry.description}</p>
                      <div className="flex justify-between items-center text-xs font-label-mono text-on-surface-variant">
                        <span>{new Date(enquiry.createdAt).toLocaleString()}</span>
                        <button 
                          onClick={() => handleDeleteEnquiry(enquiry.id)}
                          className="text-error hover:text-red-700 uppercase underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
