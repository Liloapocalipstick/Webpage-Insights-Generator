import React, { useState, useEffect } from 'react'
import { BookOpen, Link, Sparkles, Clock, FileText, Loader2, AlertCircle, ExternalLink, Quote, Target, Eye, Lightbulb, User, LogOut, Shield, Plus, Edit, Trash2, Tag, Search, Filter, Download, BookmarkPlus, Bookmark, BarChart3, TrendingUp, Calendar, SortAsc, SortDesc, X, Zap, Settings, Activity, PieChart, LineChart, Brain, Globe, Trophy, Compass } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { webReader, DevvAI, table } from '@devvai/devv-code-backend'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/store/auth-store'
import { LineChart as RechartsLineChart, Line, BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell, AreaChart, Area, RadialBarChart, RadialBar, Legend } from 'recharts'


interface ExtractedContent {
  title: string
  description: string
  content: string
  url: string
  publishedTime?: string
  wordCount: number
  readingTime: string
  summaries?: {
    oneSentence: string
    threeParagraphs: string
    full: string
  }
  analysis?: {
    keyPoints: string[]
    quotes: string[]
    viewpoints: {
      stance: string
      arguments: string[]
      counterArguments?: string[]
    }
    relatedTopics: string[]
  }
}

interface UserNote {
  _id: string
  _uid?: string
  article_id: string
  note_text: string
  note_type: 'personal' | 'highlight' | 'question' | 'summary' | 'bookmark'
  created_at: string
  updated_at: string
  position?: string
}

interface ReadingHistoryItem {
  _id: string
  title: string
  url: string
  description: string
  content: string
  read_at: string
  tags: string[]
  summaries?: any
  analysis?: any
  notes?: UserNote[]
}

interface ChartDataPoint {
  date: string
  articles: number
  readingTime: number
  day?: string
  month?: string
  hour?: number
  count?: number
}

interface ReadingInsight {
  type: 'habit' | 'recommendation' | 'achievement' | 'suggestion'
  title: string
  description: string
  icon: string
  color: string
  actionable?: boolean
  metric?: number
}

interface TagDistribution {
  name: string
  value: number
  percentage: number
}

interface ReadingPattern {
  timeOfDay: Array<{ hour: number; count: number }>
  dayOfWeek: Array<{ day: string; count: number }>
  monthlyTrend: Array<{ month: string; articles: number; readingTime: number }>
  tagDistribution: Array<{ name: string; value: number }>
}

function HomePage() {
  const [url, setUrl] = useState('')
  const [extractedContent, setExtractedContent] = useState<ExtractedContent | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false)
  const [isGeneratingAnalysis, setIsGeneratingAnalysis] = useState(false)
  const [activeTab, setActiveTab] = useState('content')
  
  // Note-taking and organization state
  const [notes, setNotes] = useState<UserNote[]>([])
  const [newNote, setNewNote] = useState('')
  const [noteType, setNoteType] = useState<UserNote['note_type']>('personal')
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<UserNote | null>(null)
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterTag, setFilterTag] = useState('')
  const [filterNoteType, setFilterNoteType] = useState<string>('')
  const [filterDateRange, setFilterDateRange] = useState<string>('')
  const [sortBy, setSortBy] = useState<'date' | 'title' | 'readingTime'>('date')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [isFilterDialogOpen, setIsFilterDialogOpen] = useState(false)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [articleTags, setArticleTags] = useState<string[]>([])
  const [newTag, setNewTag] = useState('')
  
  // Enhanced features state
  const [noteTemplates] = useState([
    { id: 'key-insight', name: 'Key Insight', template: '💡 Key Insight: ' },
    { id: 'question', name: 'Question', template: '❓ Question: ' },
    { id: 'action-item', name: 'Action Item', template: '✅ Action: ' },
    { id: 'quote', name: 'Important Quote', template: '📝 Quote: "' },
    { id: 'summary', name: 'Section Summary', template: '📋 Summary: ' }
  ])
  const [readingStats, setReadingStats] = useState({
    articlesRead: 0,
    totalReadingTime: 0,
    averageReadingSpeed: 0,
    topTags: [] as string[],
    streak: 0
  })
  
  // Chart data state
  const [readingPatterns, setReadingPatterns] = useState<ReadingPattern>({
    timeOfDay: [],
    dayOfWeek: [],
    monthlyTrend: [],
    tagDistribution: []
  })
  const [dailyReadingData, setDailyReadingData] = useState<ChartDataPoint[]>([])
  const [chartTimeRange, setChartTimeRange] = useState<'week' | 'month' | 'year'>('month')
  const [readingInsights, setReadingInsights] = useState<ReadingInsight[]>([])
  
  const { toast } = useToast()
  const { user, logout, isAuthenticated } = useAuthStore()

  const validateUrl = (urlString: string): boolean => {
    try {
      const url = new URL(urlString)
      return url.protocol === 'http:' || url.protocol === 'https:'
    } catch {
      return false
    }
  }

  const calculateReadingTime = (text: string): string => {
    const words = text.split(/\s+/).length
    const minutes = Math.ceil(words / 200) // 200 words per minute
    return `${minutes} min read`
  }

  const generateSummaries = async (content: string, title: string) => {
    setIsGeneratingSummary(true)
    const ai = new DevvAI()
    
    try {
      // One sentence summary
      const oneSentencePrompt = `Summarize this article in exactly one clear, comprehensive sentence:\n\nTitle: ${title}\n\nContent: ${content.substring(0, 3000)}...`
      const oneSentenceResponse = await ai.chat.completions.create({
        model: 'default',
        messages: [{ role: 'user', content: oneSentencePrompt }],
        temperature: 0.3,
        max_tokens: 100
      })
      
      // Three paragraphs summary
      const threeParagraphsPrompt = `Create a detailed 3-paragraph summary of this article. Each paragraph should cover different key aspects:\n\nTitle: ${title}\n\nContent: ${content.substring(0, 4000)}...`
      const threeParagraphsResponse = await ai.chat.completions.create({
        model: 'default',
        messages: [{ role: 'user', content: threeParagraphsPrompt }],
        temperature: 0.4,
        max_tokens: 400
      })
      
      // Full summary
      const fullSummaryPrompt = `Create a comprehensive summary of this article, including key points, main arguments, important details, and conclusions:\n\nTitle: ${title}\n\nContent: ${content.substring(0, 5000)}...`
      const fullSummaryResponse = await ai.chat.completions.create({
        model: 'default',
        messages: [{ role: 'user', content: fullSummaryPrompt }],
        temperature: 0.5,
        max_tokens: 800
      })

      return {
        oneSentence: oneSentenceResponse.choices[0].message.content || 'Summary unavailable',
        threeParagraphs: threeParagraphsResponse.choices[0].message.content || 'Summary unavailable', 
        full: fullSummaryResponse.choices[0].message.content || 'Summary unavailable'
      }
    } catch (error) {
      console.error('Error generating summaries:', error)
      toast({
        title: "Summary Generation Failed",
        description: "Could not generate AI summaries. Please try again.",
        variant: "destructive"
      })
      return null
    } finally {
      setIsGeneratingSummary(false)
    }
  }

  const generateAdvancedAnalysis = async (content: string, title: string) => {
    setIsGeneratingAnalysis(true)
    const ai = new DevvAI()
    
    try {
      // Extract key points
      const keyPointsPrompt = `Extract the 5-7 most important key points from this article. Return as a JSON array of strings:\n\nTitle: ${title}\n\nContent: ${content.substring(0, 4000)}...`
      const keyPointsResponse = await ai.chat.completions.create({
        model: 'default',
        messages: [{ role: 'user', content: keyPointsPrompt }],
        temperature: 0.3,
        max_tokens: 300
      })
      
      // Extract important quotes
      const quotesPrompt = `Extract 3-5 most significant quotes or key statements from this article. Return as a JSON array of strings:\n\nTitle: ${title}\n\nContent: ${content.substring(0, 4000)}...`
      const quotesResponse = await ai.chat.completions.create({
        model: 'default',
        messages: [{ role: 'user', content: quotesPrompt }],
        temperature: 0.2,
        max_tokens: 400
      })
      
      // Analyze viewpoints and arguments
      const viewpointsPrompt = `Analyze the main viewpoint/stance of this article and list the key arguments presented. Return as JSON with format: {"stance": "main viewpoint", "arguments": ["arg1", "arg2"], "counterArguments": ["counter1", "counter2"] or null}:\n\nTitle: ${title}\n\nContent: ${content.substring(0, 4000)}...`
      const viewpointsResponse = await ai.chat.completions.create({
        model: 'default',
        messages: [{ role: 'user', content: viewpointsPrompt }],
        temperature: 0.4,
        max_tokens: 400
      })
      
      // Identify related topics
      const relatedTopicsPrompt = `Identify 4-6 related topics or themes that this article connects to. Return as a JSON array of strings:\n\nTitle: ${title}\n\nContent: ${content.substring(0, 3000)}...`
      const relatedTopicsResponse = await ai.chat.completions.create({
        model: 'default',
        messages: [{ role: 'user', content: relatedTopicsPrompt }],
        temperature: 0.3,
        max_tokens: 200
      })

      // Parse JSON responses
      let keyPoints: string[] = []
      let quotes: string[] = []
      let viewpoints: any = { stance: '', arguments: [], counterArguments: null }
      let relatedTopics: string[] = []

      try {
        keyPoints = JSON.parse(keyPointsResponse.choices[0].message.content || '[]')
      } catch {
        keyPoints = (keyPointsResponse.choices[0].message.content || '').split('\n').filter(p => p.trim()).slice(0, 6)
      }

      try {
        quotes = JSON.parse(quotesResponse.choices[0].message.content || '[]')
      } catch {
        quotes = (quotesResponse.choices[0].message.content || '').split('\n').filter(q => q.trim()).slice(0, 5)
      }

      try {
        viewpoints = JSON.parse(viewpointsResponse.choices[0].message.content || '{}')
      } catch {
        viewpoints = { stance: 'Analysis unavailable', arguments: [], counterArguments: null }
      }

      try {
        relatedTopics = JSON.parse(relatedTopicsResponse.choices[0].message.content || '[]')
      } catch {
        relatedTopics = (relatedTopicsResponse.choices[0].message.content || '').split('\n').filter(t => t.trim()).slice(0, 6)
      }

      return {
        keyPoints,
        quotes,
        viewpoints,
        relatedTopics
      }
    } catch (error) {
      console.error('Error generating advanced analysis:', error)
      toast({
        title: "Analysis Generation Failed",
        description: "Could not generate advanced analysis. Please try again.",
        variant: "destructive"
      })
      return null
    } finally {
      setIsGeneratingAnalysis(false)
    }
  }

  const saveToDatabase = async (content: ExtractedContent) => {
    if (!isAuthenticated || !user) return
    
    try {
      const record = {
        title: content.title,
        url: content.url,
        description: content.description,
        content: content.content,
        word_count: content.wordCount,
        reading_time: content.readingTime,
        published_time: content.publishedTime || '',
        read_at: new Date().toISOString(),
        summaries: content.summaries ? JSON.stringify(content.summaries) : '',
        analysis: content.analysis ? JSON.stringify(content.analysis) : '',
        tags: ''
      }
      
      await table.addItem('ewpugrxnu1vk', record) // reading_history table ID
    } catch (error) {
      console.error('Error saving to database:', error)
      // Don't show error to user, just log it
    }
  }

  const extractContent = async () => {
    if (!url.trim()) {
      toast({
        title: "URL Required",
        description: "Please enter a valid URL to extract content.",
        variant: "destructive"
      })
      return
    }

    if (!validateUrl(url)) {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid URL starting with http:// or https://",
        variant: "destructive"
      })
      return
    }

    setIsLoading(true)
    setExtractedContent(null)
    
    try {
      const result = await webReader.read({ url })
      
      if (result.code === 200 && result.status === 20000) {
        const wordCount = result.data.content.split(/\s+/).length
        const readingTime = calculateReadingTime(result.data.content)
        
        const content: ExtractedContent = {
          title: result.data.title || 'Untitled',
          description: result.data.description || 'No description available', 
          content: result.data.content,
          url: result.data.url,
          publishedTime: result.data.publishedTime,
          wordCount,
          readingTime
        }
        
        setExtractedContent(content)
        setActiveTab('content')
        
        // Generate summaries and analysis in background
        const summaries = await generateSummaries(result.data.content, result.data.title || 'Untitled')
        const analysis = isAuthenticated ? await generateAdvancedAnalysis(result.data.content, result.data.title || 'Untitled') : null
        
        if (summaries || analysis) {
          const updatedContent = { 
            ...content, 
            ...(summaries && { summaries }),
            ...(analysis && { analysis })
          }
          setExtractedContent(updatedContent)
          
          // Save to database if authenticated
          if (isAuthenticated) {
            await saveToDatabase(updatedContent)
          }
        }
        
        // Save to localStorage for non-authenticated users
        if (!isAuthenticated) {
          const historyItem = {
            id: Date.now().toString(),
            title: content.title,
            url: content.url,
            description: content.description,
            readAt: new Date().toISOString(),
            wordCount: content.wordCount,
            readingTime: content.readingTime
          }
          
          const existingHistory = JSON.parse(localStorage.getItem('webReaderHistory') || '[]')
          const updatedHistory = [historyItem, ...existingHistory.slice(0, 49)] // Keep last 50
          localStorage.setItem('webReaderHistory', JSON.stringify(updatedHistory))
        }
        
        toast({
          title: "Content Extracted",
          description: `Successfully extracted ${wordCount.toLocaleString()} words from the article.`
        })
      } else {
        throw new Error('Failed to extract content')
      }
    } catch (error) {
      console.error('Error extracting content:', error)
      toast({
        title: "Extraction Failed",
        description: "Could not extract content from this URL. Please verify the URL is accessible.",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading) {
      extractContent()
    }
  }

  // Note-taking functions
  const loadNotes = async (articleId: string) => {
    if (!isAuthenticated) return
    
    try {
      const result = await table.getItems('ewpuh2i7d340', {
        query: { article_id: articleId }
      })
      
      setNotes((result.items || []) as UserNote[])
    } catch (error) {
      console.error('Error loading notes:', error)
    }
  }

  const saveNote = async () => {
    if (!isAuthenticated || !extractedContent || !newNote.trim()) return
    
    try {
      const noteData = {
        article_id: extractedContent.url, // Using URL as article ID for simplicity
        note_text: newNote.trim(),
        note_type: noteType,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        position: ''
      }
      
      await table.addItem('ewpuh2i7d340', noteData)
      
      // Reload notes to get the new note with its ID
      await loadNotes(extractedContent.url)
      setNewNote('')
      setIsNoteDialogOpen(false)
      
      toast({
        title: "Note Saved",
        description: "Your note has been saved successfully."
      })
    } catch (error) {
      console.error('Error saving note:', error)
      toast({
        title: "Save Failed",
        description: "Could not save your note. Please try again.",
        variant: "destructive"
      })
    }
  }

  const updateNote = async (noteId: string, updatedText: string) => {
    if (!isAuthenticated) return
    
    try {
      const noteToUpdate = notes.find(note => note._id === noteId)
      if (!noteToUpdate) return
      
      await table.updateItem('ewpuh2i7d340', {
        _uid: noteToUpdate._uid || user?.email || '',
        _id: noteId,
        note_text: updatedText,
        updated_at: new Date().toISOString()
      })
      
      setNotes(prev => prev.map(note => 
        note._id === noteId 
          ? { ...note, note_text: updatedText, updated_at: new Date().toISOString() }
          : note
      ))
      setEditingNote(null)
      
      toast({
        title: "Note Updated",
        description: "Your note has been updated successfully."
      })
    } catch (error) {
      console.error('Error updating note:', error)
      toast({
        title: "Update Failed",
        description: "Could not update your note. Please try again.",
        variant: "destructive"
      })
    }
  }

  const deleteNote = async (noteId: string) => {
    if (!isAuthenticated) return
    
    try {
      const noteToDelete = notes.find(note => note._id === noteId)
      if (!noteToDelete) return
      
      await table.deleteItem('ewpuh2i7d340', {
        _uid: noteToDelete._uid || user?.email || '',
        _id: noteId
      })
      
      setNotes(prev => prev.filter(note => note._id !== noteId))
      
      toast({
        title: "Note Deleted",
        description: "Your note has been deleted successfully."
      })
    } catch (error) {
      console.error('Error deleting note:', error)
      toast({
        title: "Delete Failed",
        description: "Could not delete your note. Please try again.",
        variant: "destructive"
      })
    }
  }

  const toggleBookmark = async () => {
    if (!isAuthenticated || !extractedContent) return
    
    const newBookmarkStatus = !isBookmarked
    setIsBookmarked(newBookmarkStatus)
    
    if (newBookmarkStatus) {
      // Add bookmark note
      const noteData = {
        article_id: extractedContent.url,
        note_text: 'Bookmarked article',
        note_type: 'bookmark' as const,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        position: ''
      }
      
      try {
        await table.addItem('ewpuh2i7d340', noteData)
        toast({
          title: "Bookmarked",
          description: "Article has been bookmarked."
        })
      } catch (error) {
        console.error('Error bookmarking:', error)
        setIsBookmarked(false)
      }
    } else {
      // Remove bookmark
      const bookmarkNote = notes.find(note => note.note_type === 'bookmark')
      if (bookmarkNote) {
        await deleteNote(bookmarkNote._id)
      }
    }
  }

  const addTag = () => {
    if (newTag.trim() && !articleTags.includes(newTag.trim())) {
      setArticleTags(prev => [...prev, newTag.trim()])
      setNewTag('')
    }
  }

  const removeTag = (tagToRemove: string) => {
    setArticleTags(prev => prev.filter(tag => tag !== tagToRemove))
  }

  const exportContent = () => {
    if (!extractedContent) return
    
    const exportData = {
      title: extractedContent.title,
      url: extractedContent.url,
      content: extractedContent.content,
      summaries: extractedContent.summaries,
      analysis: extractedContent.analysis,
      notes: notes,
      tags: articleTags,
      exported_at: new Date().toISOString()
    }
    
    const dataStr = JSON.stringify(exportData, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${extractedContent.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    
    toast({
      title: "Export Complete",
      description: "Content has been exported successfully."
    })
  }

  const loadReadingHistory = async () => {
    if (!isAuthenticated) return
    
    try {
      const result = await table.getItems('ewpugrxnu1vk', {
        query: { _uid: user?.email || '' },
        sort: '_id',
        order: 'desc',
        limit: 50
      })
      
      setReadingHistory((result.items || []) as ReadingHistoryItem[])
    } catch (error) {
      console.error('Error loading reading history:', error)
    }
  }

  // Load notes when content changes
  useEffect(() => {
    if (extractedContent && isAuthenticated) {
      loadNotes(extractedContent.url)
      // Check if bookmarked
      const bookmarkExists = notes.some(note => note.note_type === 'bookmark')
      setIsBookmarked(bookmarkExists)
    }
  }, [extractedContent, isAuthenticated, notes])

  // Load reading history on mount
  useEffect(() => {
    if (isAuthenticated) {
      loadReadingHistory()
      loadReadingStats()
    }
  }, [isAuthenticated, user])

  // Enhanced filtering and organization functions
  const loadReadingStats = async () => {
    try {
      const historyResponse = await table.getItems('reading_history', {
        query: {
          _uid: user?.email || ''
        }
      })
      
      const notesResponse = await table.getItems('user_notes', {
        query: {
          _uid: user?.email || ''
        }
      })

      const articles = historyResponse.items || []
      const allNotes = notesResponse.items || []
      
      // Calculate statistics
      const totalWords = articles.reduce((sum: number, article: any) => {
        return sum + (article.content?.split(' ').length || 0)
      }, 0)
      
      const avgWordsPerMinute = 200 // Standard reading speed
      const totalMinutes = Math.round(totalWords / avgWordsPerMinute)
      
      // Get tag frequency
      const tagCounts: Record<string, number> = {}
      articles.forEach((article: any) => {
        if (article.tags) {
          article.tags.forEach((tag: string) => {
            tagCounts[tag] = (tagCounts[tag] || 0) + 1
          })
        }
      })
      
      const topTags = Object.entries(tagCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([tag]) => tag)
      
      // Calculate reading streak (simplified)
      const sortedDates = articles
        .map((a: any) => new Date(a.read_at).toDateString())
        .sort()
      const uniqueDates = [...new Set(sortedDates)]
      const streak = calculateReadingStreak(uniqueDates as string[])
      
      setReadingStats({
        articlesRead: articles.length,
        totalReadingTime: totalMinutes,
        averageReadingSpeed: avgWordsPerMinute,
        topTags,
        streak
      })
      
      // Process chart data
      processChartData(articles as ReadingHistoryItem[])
    } catch (error) {
      console.error('Error loading reading stats:', error)
    }
  }

  const calculateReadingStreak = (dates: string[]): number => {
    if (dates.length === 0) return 0
    
    let streak = 1
    for (let i = dates.length - 1; i > 0; i--) {
      const current = new Date(dates[i])
      const previous = new Date(dates[i - 1])
      const diffDays = Math.floor((current.getTime() - previous.getTime()) / (1000 * 60 * 60 * 24))
      
      if (diffDays === 1) {
        streak++
      } else {
        break
      }
    }
    return streak
  }

  // Chart data processing functions
  const processChartData = (articles: ReadingHistoryItem[]) => {
    // Daily reading data for line chart
    const dailyData = processDailyReadingData(articles)
    setDailyReadingData(dailyData)
    
    // Reading patterns analysis
    const patterns = processReadingPatterns(articles)
    setReadingPatterns(patterns)
    
    // Generate reading insights
    const insights = generateReadingInsights(articles, readingStats, patterns)
    setReadingInsights(insights)
  }

  const processDailyReadingData = (articles: ReadingHistoryItem[]): ChartDataPoint[] => {
    const now = new Date()
    const daysToShow = chartTimeRange === 'week' ? 7 : chartTimeRange === 'month' ? 30 : 365
    const data: ChartDataPoint[] = []
    
    for (let i = daysToShow - 1; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      const dayArticles = articles.filter(article => {
        const articleDate = new Date(article.read_at).toISOString().split('T')[0]
        return articleDate === dateStr
      })
      
      const readingTime = dayArticles.reduce((sum, article) => {
        const wordCount = article.content?.split(' ').length || 0
        return sum + Math.round(wordCount / 200) // 200 WPM average
      }, 0)
      
      data.push({
        date: chartTimeRange === 'year' ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 
              chartTimeRange === 'month' ? date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }) :
              date.toLocaleDateString('en-US', { weekday: 'short' }),
        articles: dayArticles.length,
        readingTime
      })
    }
    
    return data
  }

  const processReadingPatterns = (articles: ReadingHistoryItem[]): ReadingPattern => {
    // Time of day pattern
    const hourCounts: Record<number, number> = {}
    articles.forEach(article => {
      const hour = new Date(article.read_at).getHours()
      hourCounts[hour] = (hourCounts[hour] || 0) + 1
    })
    
    const timeOfDay = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      count: hourCounts[hour] || 0
    }))
    
    // Day of week pattern
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const dayCounts: Record<string, number> = {}
    articles.forEach(article => {
      const dayName = dayNames[new Date(article.read_at).getDay()]
      dayCounts[dayName] = (dayCounts[dayName] || 0) + 1
    })
    
    const dayOfWeek = dayNames.map(day => ({
      day,
      count: dayCounts[day] || 0
    }))
    
    // Monthly trend (last 12 months)
    const monthlyData: Record<string, { articles: number; readingTime: number }> = {}
    const now = new Date()
    
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      monthlyData[monthKey] = { articles: 0, readingTime: 0 }
    }
    
    articles.forEach(article => {
      const articleDate = new Date(article.read_at)
      const monthKey = articleDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      if (monthlyData[monthKey]) {
        monthlyData[monthKey].articles += 1
        const wordCount = article.content?.split(' ').length || 0
        monthlyData[monthKey].readingTime += Math.round(wordCount / 200)
      }
    })
    
    const monthlyTrend = Object.entries(monthlyData).map(([month, data]) => ({
      month,
      articles: data.articles,
      readingTime: data.readingTime
    }))
    
    // Tag distribution
    const tagCounts: Record<string, number> = {}
    articles.forEach(article => {
      if (article.tags) {
        article.tags.forEach(tag => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1
        })
      }
    })
    
    const tagDistribution = Object.entries(tagCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([name, value]) => ({ name, value }))
    
    return {
      timeOfDay,
      dayOfWeek,
      monthlyTrend,
      tagDistribution
    }
  }

  const generateReadingInsights = (articles: ReadingHistoryItem[], stats: any, patterns: any): ReadingInsight[] => {
    const insights: ReadingInsight[] = []
    
    // Analyze reading habits
    if (articles.length > 0) {
      // Peak reading time analysis
      const peakHour = patterns.timeOfDay.reduce((max: any, current: any) => 
        current.count > max.count ? current : max
      )
      if (peakHour.count >= 3) {
        const timeLabel = peakHour.hour < 12 ? 'morning' : 
                         peakHour.hour < 17 ? 'afternoon' : 'evening'
        insights.push({
          type: 'habit',
          title: `${timeLabel.charAt(0).toUpperCase() + timeLabel.slice(1)} Reader`,
          description: `You read most articles at ${peakHour.hour}:00. Consider scheduling important reading during your peak focus time.`,
          icon: 'Clock',
          color: 'text-blue-500',
          metric: peakHour.count
        })
      }

      // Favorite day analysis
      const favoriteDay = patterns.dayOfWeek.reduce((max: any, current: any) => 
        current.count > max.count ? current : max
      )
      if (favoriteDay.count >= 2) {
        insights.push({
          type: 'habit',
          title: `${favoriteDay.day} Enthusiast`,
          description: `${favoriteDay.day}s are your most productive reading days. You've read ${favoriteDay.count} articles on ${favoriteDay.day}s.`,
          icon: 'Calendar',
          color: 'text-green-500',
          metric: favoriteDay.count
        })
      }

      // Reading speed insights
      if (stats.averageReadingSpeed > 250) {
        insights.push({
          type: 'achievement',
          title: 'Speed Reader',
          description: `You read at ${stats.averageReadingSpeed} WPM, above average! Consider tackling longer, more complex articles.`,
          icon: 'Zap',
          color: 'text-yellow-500',
          actionable: true
        })
      } else if (stats.averageReadingSpeed < 150) {
        insights.push({
          type: 'suggestion',
          title: 'Deep Reader',
          description: `You take time to absorb content (${stats.averageReadingSpeed} WPM). This thorough approach is great for retention!`,
          icon: 'Brain',
          color: 'text-purple-500'
        })
      }

      // Content diversity analysis
      const uniqueTopics = patterns.tagDistribution.length
      if (uniqueTopics >= 5) {
        insights.push({
          type: 'achievement',
          title: 'Diverse Learner',
          description: `You explore ${uniqueTopics} different topics. This diverse reading builds well-rounded knowledge.`,
          icon: 'Globe',
          color: 'text-indigo-500',
          metric: uniqueTopics
        })
      }

      // Streak achievements
      if (stats.streak >= 7) {
        insights.push({
          type: 'achievement',
          title: 'Consistency Master',
          description: `${stats.streak}-day reading streak! Consistent daily reading builds strong learning habits.`,
          icon: 'Trophy',
          color: 'text-orange-500',
          metric: stats.streak
        })
      }

      // Recent activity recommendations
      const recentArticles = articles.filter(article => {
        const articleDate = new Date(article.read_at)
        const daysAgo = Math.floor((Date.now() - articleDate.getTime()) / (1000 * 60 * 60 * 24))
        return daysAgo <= 7
      })

      if (recentArticles.length === 0 && articles.length > 0) {
        insights.push({
          type: 'recommendation',
          title: 'Time to Dive Back In',
          description: "It's been a while since your last read. Revisit your bookmarked articles or explore new topics!",
          icon: 'BookOpen',
          color: 'text-blue-600',
          actionable: true
        })
      }

      // Content type recommendations
      const topTopic = patterns.tagDistribution[0]
      if (topTopic && topTopic.value >= 3) {
        insights.push({
          type: 'recommendation',
          title: `Expand Beyond ${topTopic.name}`,
          description: `You love ${topTopic.name} content! Try exploring related topics like AI, productivity, or research methods.`,
          icon: 'Compass',
          color: 'text-teal-500',
          actionable: true
        })
      }

      // Reading goal suggestions
      const weeklyAverage = articles.length > 0 ? Math.ceil(articles.length / 4) : 0
      if (weeklyAverage > 5) {
        insights.push({
          type: 'suggestion',
          title: 'Consider Quality Focus',
          description: `You read ${weeklyAverage} articles weekly. Try spending more time with fewer, high-quality pieces for deeper insights.`,
          icon: 'Target',
          color: 'text-rose-500',
          actionable: true
        })
      } else if (weeklyAverage < 2 && articles.length > 0) {
        insights.push({
          type: 'recommendation',
          title: 'Boost Your Reading',
          description: `Set a goal to read 3-5 articles weekly. Small, consistent progress builds lasting knowledge.`,
          icon: 'TrendingUp',
          color: 'text-emerald-500',
          actionable: true
        })
      }
    }

    // New user recommendations
    if (articles.length === 0) {
      insights.push({
        type: 'recommendation',
        title: 'Start Your Reading Journey',
        description: 'Begin by reading articles on topics you\'re curious about. Use tags to organize and track your interests.',
        icon: 'Compass',
        color: 'text-blue-500',
        actionable: true
      })
    }

    return insights.slice(0, 6) // Limit to top 6 insights
  }

  const applyAdvancedFilters = (items: ReadingHistoryItem[]) => {
    return items
      .filter(item => {
        // Search filter
        if (searchQuery && !(
          item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
        )) {
          return false
        }
        
        // Tag filter
        if (filterTag && !item.tags?.includes(filterTag)) {
          return false
        }
        
        // Date range filter
        if (filterDateRange) {
          const itemDate = new Date(item.read_at)
          const today = new Date()
          let daysAgo = 0
          
          switch (filterDateRange) {
            case 'today':
              daysAgo = 0
              break
            case 'week':
              daysAgo = 7
              break
            case 'month':
              daysAgo = 30
              break
            case 'year':
              daysAgo = 365
              break
          }
          
          if (daysAgo > 0) {
            const cutoffDate = new Date(today.getTime() - (daysAgo * 24 * 60 * 60 * 1000))
            if (itemDate < cutoffDate) {
              return false
            }
          } else if (filterDateRange === 'today') {
            if (itemDate.toDateString() !== today.toDateString()) {
              return false
            }
          }
        }
        
        return true
      })
      .sort((a, b) => {
        const multiplier = sortOrder === 'asc' ? 1 : -1
        
        switch (sortBy) {
          case 'title':
            return multiplier * a.title.localeCompare(b.title)
          case 'readingTime':
            // Estimate reading time based on description length
            const aTime = a.description.split(' ').length
            const bTime = b.description.split(' ').length
            return multiplier * (aTime - bTime)
          case 'date':
          default:
            return multiplier * (new Date(b.read_at).getTime() - new Date(a.read_at).getTime())
        }
      })
  }

  const useNoteTemplate = (template: string) => {
    setNewNote(template)
    setIsNoteDialogOpen(true)
  }

  const clearAllFilters = () => {
    setSearchQuery('')
    setFilterTag('')
    setFilterNoteType('')
    setFilterDateRange('')
    setSortBy('date')
    setSortOrder('desc')
  }

  const getFilteredNotes = () => {
    return notes.filter(note => {
      if (filterNoteType && note.note_type !== filterNoteType) {
        return false
      }
      return true
    })
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* User Header */}
        {isAuthenticated && user && (
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">{user.name}</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <BookOpen className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              WebReader Pro
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Transform any webpage into intelligent summaries and insights. Extract, analyze, and understand web content with AI-powered precision.
          </p>
          {!isAuthenticated && (
            <div className="mt-6 space-y-3">
              <Badge variant="outline" className="block">
                Sign in for advanced features and persistent history
              </Badge>
              <Button asChild>
                <a href="/advanced">
                  <Shield className="w-4 h-4 mr-2" />
                  Get Advanced Features
                </a>
              </Button>
            </div>
          )}
        </div>

        {/* URL Input */}
        <Card className="mb-8 max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link className="w-5 h-5" />
              Extract Web Content
            </CardTitle>
            <CardDescription>
              Enter any webpage URL to extract and analyze its content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                type="url"
                placeholder="https://example.com/article"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
                className="flex-1"
              />
              <Button 
                onClick={extractContent} 
                disabled={isLoading || !url.trim()}
                className="min-w-[120px]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Reading...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Extract
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Content Display */}
        {extractedContent && (
          <Card className="max-w-6xl mx-auto">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <CardTitle className="text-2xl mb-2">
                    {extractedContent.title}
                  </CardTitle>
                  <CardDescription className="text-base mb-4">
                    {extractedContent.description}
                  </CardDescription>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {extractedContent.readingTime}
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText className="w-4 h-4" />
                      {extractedContent.wordCount.toLocaleString()} words
                    </div>
                    {extractedContent.publishedTime && (
                      <Badge variant="outline">
                        {new Date(extractedContent.publishedTime).toLocaleDateString()}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isAuthenticated && (
                    <>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={toggleBookmark}
                        className={isBookmarked ? "bg-primary/10 text-primary" : ""}
                      >
                        {isBookmarked ? (
                          <Bookmark className="w-4 h-4 mr-1" />
                        ) : (
                          <BookmarkPlus className="w-4 h-4 mr-1" />
                        )}
                        {isBookmarked ? 'Saved' : 'Save'}
                      </Button>
                      <Dialog open={isNoteDialogOpen} onOpenChange={setIsNoteDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Plus className="w-4 h-4 mr-1" />
                            Note
                          </Button>
                        </DialogTrigger>
                      </Dialog>
                      <Button variant="outline" size="sm" onClick={exportContent}>
                        <Download className="w-4 h-4 mr-1" />
                        Export
                      </Button>
                    </>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <a href={extractedContent.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4 mr-1" />
                      Original
                    </a>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className={`grid w-full max-w-4xl ${isAuthenticated ? 'grid-cols-9' : 'grid-cols-4'}`}>
                  <TabsTrigger value="content">Content</TabsTrigger>
                  <TabsTrigger value="brief">Brief</TabsTrigger>
                  <TabsTrigger value="detailed">Detailed</TabsTrigger>
                  <TabsTrigger value="full">Full</TabsTrigger>
                  {isAuthenticated && (
                    <>
                      <TabsTrigger value="analysis">Analysis</TabsTrigger>
                      <TabsTrigger value="insights">Insights</TabsTrigger>
                      <TabsTrigger value="notes">Notes</TabsTrigger>
                      <TabsTrigger value="organize">Organize</TabsTrigger>
                      <TabsTrigger value="stats">Stats</TabsTrigger>
                    </>
                  )}
                </TabsList>
                
                <TabsContent value="content" className="mt-6">
                  <div className="reading-content prose max-w-none">
                    <div dangerouslySetInnerHTML={{ 
                      __html: extractedContent.content
                        .replace(/\n\n/g, '</p><p>')
                        .replace(/^/, '<p>')
                        .replace(/$/, '</p>')
                        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                        .replace(/\*(.*?)\*/g, '<em>$1</em>')
                    }} />
                  </div>
                </TabsContent>
                
                <TabsContent value="brief" className="mt-6">
                  {isGeneratingSummary ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-8 h-8 animate-spin text-primary mr-3" />
                      <span className="text-lg">Generating AI summary...</span>
                    </div>
                  ) : extractedContent.summaries?.oneSentence ? (
                    <div className="bg-muted/50 p-6 rounded-lg">
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-primary" />
                        One-Sentence Summary
                      </h3>
                      <p className="text-lg leading-relaxed">{extractedContent.summaries.oneSentence}</p>
                    </div>
                  ) : (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        AI summary is being generated. Please wait a moment.
                      </AlertDescription>
                    </Alert>
                  )}
                </TabsContent>
                
                <TabsContent value="detailed" className="mt-6">
                  {isGeneratingSummary ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-8 h-8 animate-spin text-primary mr-3" />
                      <span className="text-lg">Generating AI summary...</span>
                    </div>
                  ) : extractedContent.summaries?.threeParagraphs ? (
                    <div className="bg-muted/50 p-6 rounded-lg">
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-secondary" />
                        Three-Paragraph Summary
                      </h3>
                      <div className="prose max-w-none">
                        {extractedContent.summaries.threeParagraphs.split('\n\n').map((paragraph, index) => (
                          <p key={index} className="mb-4 leading-relaxed">{paragraph}</p>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        AI summary is being generated. Please wait a moment.
                      </AlertDescription>
                    </Alert>
                  )}
                </TabsContent>
                
                <TabsContent value="full" className="mt-6">
                  {isGeneratingSummary ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-8 h-8 animate-spin text-primary mr-3" />
                      <span className="text-lg">Generating AI summary...</span>
                    </div>
                  ) : extractedContent.summaries?.full ? (
                    <div className="bg-muted/50 p-6 rounded-lg">
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-accent" />
                        Comprehensive Summary
                      </h3>
                      <div className="prose max-w-none">
                        {extractedContent.summaries.full.split('\n\n').map((paragraph, index) => (
                          <p key={index} className="mb-4 leading-relaxed">{paragraph}</p>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        AI summary is being generated. Please wait a moment.
                      </AlertDescription>
                    </Alert>
                  )}
                </TabsContent>

                {isAuthenticated && (
                  <TabsContent value="analysis" className="mt-6">
                    {isGeneratingAnalysis ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-primary mr-3" />
                        <span className="text-lg">Generating advanced analysis...</span>
                      </div>
                    ) : extractedContent.analysis ? (
                    <div className="space-y-6">
                      {/* Key Points */}
                      <div className="bg-muted/50 p-6 rounded-lg">
                        <h3 className="font-semibold mb-4 flex items-center gap-2">
                          <Target className="w-5 h-5 text-primary" />
                          Key Points
                        </h3>
                        <ul className="space-y-2">
                          {extractedContent.analysis.keyPoints.map((point, index) => (
                            <li key={index} className="flex items-start gap-3">
                              <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0" />
                              <span className="leading-relaxed">{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Important Quotes */}
                      <div className="bg-muted/50 p-6 rounded-lg">
                        <h3 className="font-semibold mb-4 flex items-center gap-2">
                          <Quote className="w-5 h-5 text-secondary" />
                          Important Quotes
                        </h3>
                        <div className="space-y-3">
                          {extractedContent.analysis.quotes.map((quote, index) => (
                            <blockquote key={index} className="border-l-4 border-secondary pl-4 italic text-muted-foreground">
                              {quote}
                            </blockquote>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        Advanced analysis is being generated. Please wait a moment.
                      </AlertDescription>
                      </Alert>
                    )}
                  </TabsContent>
                )}

                {isAuthenticated && (
                  <TabsContent value="insights" className="mt-6">
                    {isGeneratingAnalysis ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-primary mr-3" />
                        <span className="text-lg">Generating insights...</span>
                      </div>
                    ) : extractedContent.analysis ? (
                    <div className="space-y-6">
                      {/* Viewpoints and Arguments */}
                      <div className="bg-muted/50 p-6 rounded-lg">
                        <h3 className="font-semibold mb-4 flex items-center gap-2">
                          <Eye className="w-5 h-5 text-accent" />
                          Article Viewpoint
                        </h3>
                        <div className="space-y-4">
                          <div>
                            <h4 className="font-medium mb-2">Main Stance:</h4>
                            <p className="text-muted-foreground leading-relaxed">{extractedContent.analysis.viewpoints.stance}</p>
                          </div>
                          
                          <Separator />
                          
                          <div>
                            <h4 className="font-medium mb-3">Supporting Arguments:</h4>
                            <ul className="space-y-2">
                              {extractedContent.analysis.viewpoints.arguments.map((arg, index) => (
                                <li key={index} className="flex items-start gap-3">
                                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                                  <span className="leading-relaxed text-sm">{arg}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {extractedContent.analysis.viewpoints.counterArguments && extractedContent.analysis.viewpoints.counterArguments.length > 0 && (
                            <>
                              <Separator />
                              <div>
                                <h4 className="font-medium mb-3">Counter Arguments:</h4>
                                <ul className="space-y-2">
                                  {extractedContent.analysis.viewpoints.counterArguments.map((counter, index) => (
                                    <li key={index} className="flex items-start gap-3">
                                      <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                                      <span className="leading-relaxed text-sm">{counter}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Related Topics */}
                      <div className="bg-muted/50 p-6 rounded-lg">
                        <h3 className="font-semibold mb-4 flex items-center gap-2">
                          <Lightbulb className="w-5 h-5 text-primary" />
                          Related Topics
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {extractedContent.analysis.relatedTopics.map((topic, index) => (
                            <Badge key={index} variant="secondary" className="px-3 py-1">
                              {topic}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        Insights are being generated. Please wait a moment.
                      </AlertDescription>
                    </Alert>
                  )}
                  </TabsContent>
                )}

                {/* Notes Tab */}
                {isAuthenticated && (
                  <TabsContent value="notes" className="mt-6">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-semibold">My Notes</h3>
                        <div className="flex gap-2">
                          {/* Note Templates Quick Actions */}
                          <div className="flex gap-1 mr-2">
                            {noteTemplates.slice(0, 3).map((template) => (
                              <Button
                                key={template.id}
                                variant="outline"
                                size="sm"
                                onClick={() => useNoteTemplate(template.template)}
                                className="text-xs px-2"
                              >
                                <Zap className="w-3 h-3 mr-1" />
                                {template.name}
                              </Button>
                            ))}
                          </div>
                          <Dialog open={isNoteDialogOpen} onOpenChange={setIsNoteDialogOpen}>
                            <DialogTrigger asChild>
                              <Button size="sm">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Note
                              </Button>
                            </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Add Note</DialogTitle>
                              <DialogDescription>
                                Add your thoughts, highlights, or questions about this article.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <label className="text-sm font-medium mb-2 block">Quick Templates</label>
                                <div className="flex flex-wrap gap-2 mb-3">
                                  {noteTemplates.map((template) => (
                                    <Button
                                      key={template.id}
                                      variant="outline"
                                      size="sm"
                                      onClick={() => useNoteTemplate(template.template)}
                                      className="text-xs"
                                    >
                                      {template.name}
                                    </Button>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <label className="text-sm font-medium mb-2 block">Note Type</label>
                                <Select value={noteType} onValueChange={(value) => setNoteType(value as UserNote['note_type'])}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="personal">Personal Note</SelectItem>
                                    <SelectItem value="highlight">Highlight</SelectItem>
                                    <SelectItem value="question">Question</SelectItem>
                                    <SelectItem value="summary">Summary</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <label className="text-sm font-medium mb-2 block">Note Content</label>
                                <Textarea 
                                  value={newNote}
                                  onChange={(e) => setNewNote(e.target.value)}
                                  placeholder="Write your note here..."
                                  rows={4}
                                />
                              </div>
                              <div className="flex gap-2 justify-end">
                                <Button variant="outline" onClick={() => setIsNoteDialogOpen(false)}>
                                  Cancel
                                </Button>
                                <Button onClick={saveNote} disabled={!newNote.trim()}>
                                  Save Note
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                        </div>
                      </div>

                      {/* Note Filters */}
                      {notes.length > 0 && (
                        <div className="flex items-center gap-4 mb-4">
                          <div className="flex items-center gap-2">
                            <Filter className="w-4 h-4 text-muted-foreground" />
                            <Select value={filterNoteType} onValueChange={setFilterNoteType}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="All note types" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="">All Types</SelectItem>
                                <SelectItem value="personal">Personal</SelectItem>
                                <SelectItem value="highlight">Highlights</SelectItem>
                                <SelectItem value="question">Questions</SelectItem>
                                <SelectItem value="summary">Summaries</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          {filterNoteType && (
                            <Button variant="ghost" size="sm" onClick={() => setFilterNoteType('')}>
                              <X className="w-4 h-4 mr-1" />
                              Clear Filter
                            </Button>
                          )}
                        </div>
                      )}

                      {notes.length > 0 ? (
                        <div className="space-y-4">
                          {getFilteredNotes().filter(note => note.note_type !== 'bookmark').map((note) => (
                            <Card key={note._id} className="p-4">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Badge variant="secondary" className="text-xs">
                                      {note.note_type === 'personal' ? 'Personal' :
                                       note.note_type === 'highlight' ? 'Highlight' :
                                       note.note_type === 'question' ? 'Question' :
                                       note.note_type === 'summary' ? 'Summary' : note.note_type}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">
                                      {new Date(note.created_at).toLocaleDateString()}
                                    </span>
                                  </div>
                                  {editingNote?._id === note._id ? (
                                    <div className="space-y-2">
                                      <Textarea 
                                        value={editingNote.note_text}
                                        onChange={(e) => setEditingNote({...editingNote, note_text: e.target.value})}
                                        rows={3}
                                      />
                                      <div className="flex gap-2">
                                        <Button size="sm" onClick={() => updateNote(note._id, editingNote.note_text)}>
                                          Save
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => setEditingNote(null)}>
                                          Cancel
                                        </Button>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-sm leading-relaxed">{note.note_text}</p>
                                  )}
                                </div>
                                <div className="flex gap-1">
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => setEditingNote(note)}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => deleteNote(note._id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12 text-muted-foreground">
                          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                          <p>No notes yet. Add your first note to get started!</p>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                )}

                {/* Organize Tab */}
                {isAuthenticated && (
                  <TabsContent value="organize" className="mt-6">
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-xl font-semibold mb-4">Article Tags</h3>
                        <div className="flex gap-2 mb-4">
                          <Input 
                            value={newTag}
                            onChange={(e) => setNewTag(e.target.value)}
                            placeholder="Add a tag..."
                            onKeyPress={(e) => e.key === 'Enter' && addTag()}
                            className="max-w-xs"
                          />
                          <Button onClick={addTag} disabled={!newTag.trim()}>
                            <Tag className="w-4 h-4 mr-2" />
                            Add Tag
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {articleTags.map((tag, index) => (
                            <Badge key={index} variant="secondary" className="px-3 py-1">
                              {tag}
                              <button 
                                onClick={() => removeTag(tag)}
                                className="ml-2 hover:bg-destructive hover:text-destructive-foreground rounded-full w-4 h-4 flex items-center justify-center text-xs"
                              >
                                ×
                              </button>
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <Separator />

                      <div>
                        <h3 className="text-xl font-semibold mb-4">Reading History & Advanced Filters</h3>
                        
                        {/* Advanced Filter Controls */}
                        <div className="bg-muted/30 rounded-lg p-4 mb-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                            <div>
                              <label className="text-sm font-medium mb-2 block">Search</label>
                              <Input 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search articles..."
                                className="w-full"
                              />
                            </div>
                            
                            <div>
                              <label className="text-sm font-medium mb-2 block">Filter by Tag</label>
                              <Select value={filterTag} onValueChange={setFilterTag}>
                                <SelectTrigger>
                                  <SelectValue placeholder="All tags" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="">All Tags</SelectItem>
                                  {readingStats.topTags.map((tag) => (
                                    <SelectItem key={tag} value={tag}>{tag}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div>
                              <label className="text-sm font-medium mb-2 block">Date Range</label>
                              <Select value={filterDateRange} onValueChange={setFilterDateRange}>
                                <SelectTrigger>
                                  <SelectValue placeholder="All time" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="">All Time</SelectItem>
                                  <SelectItem value="today">Today</SelectItem>
                                  <SelectItem value="week">This Week</SelectItem>
                                  <SelectItem value="month">This Month</SelectItem>
                                  <SelectItem value="year">This Year</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div>
                              <label className="text-sm font-medium mb-2 block">Sort By</label>
                              <div className="flex gap-1">
                                <Select value={sortBy} onValueChange={(value) => setSortBy(value as 'date' | 'title' | 'readingTime')}>
                                  <SelectTrigger className="flex-1">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="date">Date</SelectItem>
                                    <SelectItem value="title">Title</SelectItem>
                                    <SelectItem value="readingTime">Reading Time</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                                  className="px-2"
                                >
                                  {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                                </Button>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={clearAllFilters}>
                              <X className="w-4 h-4 mr-1" />
                              Clear All Filters
                            </Button>
                            <Dialog open={isFilterDialogOpen} onOpenChange={setIsFilterDialogOpen}>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm">
                                  <Settings className="w-4 h-4 mr-1" />
                                  Filter Options
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Advanced Filter Options</DialogTitle>
                                  <DialogDescription>
                                    Configure advanced filtering and sorting options for your reading history.
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <p className="text-sm text-muted-foreground">
                                    Use the controls above to filter and sort your reading history. 
                                    You can search by title or content, filter by tags and date ranges, 
                                    and sort by different criteria.
                                  </p>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>

                        {readingHistory.length > 0 ? (
                          <div className="space-y-3">
                            {applyAdvancedFilters(readingHistory)
                              .slice(0, 20)
                              .map((item) => (
                                <Card key={item._id} className="p-4 hover:bg-muted/50 transition-colors">
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                      <h4 className="font-medium mb-1 line-clamp-1">{item.title}</h4>
                                      <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{item.description}</p>
                                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                        <span>{new Date(item.read_at).toLocaleDateString()}</span>
                                        {item.tags && item.tags.length > 0 && (
                                          <div className="flex gap-1">
                                            {item.tags.slice(0, 3).map((tag, tagIndex) => (
                                              <Badge key={tagIndex} variant="outline" className="text-xs px-1 py-0">
                                                {tag}
                                              </Badge>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => {
                                        setUrl(item.url)
                                        extractContent()
                                      }}
                                    >
                                      Re-read
                                    </Button>
                                  </div>
                                </Card>
                              ))}
                          </div>
                        ) : (
                          <div className="text-center py-12 text-muted-foreground">
                            <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>No reading history yet. Start reading articles to build your history!</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </TabsContent>
                )}

                {/* Stats Tab */}
                {isAuthenticated && (
                  <TabsContent value="stats" className="mt-6">
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Reading Statistics Cards */}
                        <Card className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                              <BookOpen className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Articles Read</p>
                              <p className="text-2xl font-bold">{readingStats.articlesRead}</p>
                            </div>
                          </div>
                        </Card>

                        <Card className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-500/10 rounded-lg">
                              <Clock className="w-5 h-5 text-blue-500" />
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Reading Time</p>
                              <p className="text-2xl font-bold">{readingStats.totalReadingTime}m</p>
                            </div>
                          </div>
                        </Card>

                        <Card className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-500/10 rounded-lg">
                              <TrendingUp className="w-5 h-5 text-green-500" />
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Reading Speed</p>
                              <p className="text-2xl font-bold">{readingStats.averageReadingSpeed} wpm</p>
                            </div>
                          </div>
                        </Card>

                        <Card className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-orange-500/10 rounded-lg">
                              <Calendar className="w-5 h-5 text-orange-500" />
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Reading Streak</p>
                              <p className="text-2xl font-bold">{readingStats.streak} days</p>
                            </div>
                          </div>
                        </Card>
                      </div>

                      <Separator />

                      {/* Advanced Data Visualization */}
                      <div>
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="text-xl font-semibold flex items-center gap-2">
                            <Activity className="w-5 h-5" />
                            Reading Analytics & Patterns
                          </h3>
                          <div className="flex items-center gap-2">
                            <Select value={chartTimeRange} onValueChange={(value: 'week' | 'month' | 'year') => {
                              setChartTimeRange(value)
                              if (isAuthenticated && readingHistory.length > 0) {
                                processChartData(readingHistory)
                              }
                            }}>
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="week">Last Week</SelectItem>
                                <SelectItem value="month">Last Month</SelectItem>
                                <SelectItem value="year">Last Year</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        {/* Daily Reading Activity Chart */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                          <Card className="p-6">
                            <div className="flex items-center gap-2 mb-4">
                              <LineChart className="w-5 h-5 text-blue-500" />
                              <h4 className="font-medium">Daily Reading Activity</h4>
                            </div>
                            <div className="h-64">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={dailyReadingData}>
                                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                                  <XAxis 
                                    dataKey="date" 
                                    fontSize={12}
                                    tickLine={false}
                                    className="text-muted-foreground"
                                  />
                                  <YAxis 
                                    fontSize={12}
                                    tickLine={false}
                                    className="text-muted-foreground"
                                  />
                                  <Tooltip 
                                    contentStyle={{ 
                                      backgroundColor: 'hsl(var(--card))', 
                                      border: '1px solid hsl(var(--border))',
                                      borderRadius: '8px'
                                    }}
                                  />
                                  <Area 
                                    type="monotone" 
                                    dataKey="articles" 
                                    stroke="hsl(var(--primary))" 
                                    fill="hsl(var(--primary))"
                                    fillOpacity={0.2}
                                    strokeWidth={2}
                                  />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          </Card>

                          <Card className="p-6">
                            <div className="flex items-center gap-2 mb-4">
                              <Clock className="w-5 h-5 text-green-500" />
                              <h4 className="font-medium">Reading Time Distribution</h4>
                            </div>
                            <div className="h-64">
                              <ResponsiveContainer width="100%" height="100%">
                                <RechartsBarChart data={dailyReadingData}>
                                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                                  <XAxis 
                                    dataKey="date" 
                                    fontSize={12}
                                    tickLine={false}
                                    className="text-muted-foreground"
                                  />
                                  <YAxis 
                                    fontSize={12}
                                    tickLine={false}
                                    className="text-muted-foreground"
                                  />
                                  <Tooltip 
                                    contentStyle={{ 
                                      backgroundColor: 'hsl(var(--card))', 
                                      border: '1px solid hsl(var(--border))',
                                      borderRadius: '8px'
                                    }}
                                    formatter={(value) => [`${value} min`, 'Reading Time']}
                                  />
                                  <Bar 
                                    dataKey="readingTime" 
                                    fill="hsl(var(--chart-2))"
                                    radius={[4, 4, 0, 0]}
                                  />
                                </RechartsBarChart>
                              </ResponsiveContainer>
                            </div>
                          </Card>
                        </div>

                        {/* Reading Patterns */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                          <Card className="p-6">
                            <div className="flex items-center gap-2 mb-4">
                              <Clock className="w-5 h-5 text-orange-500" />
                              <h4 className="font-medium">Reading Hours</h4>
                            </div>
                            <div className="h-48">
                              <ResponsiveContainer width="100%" height="100%">
                                <RechartsLineChart data={readingPatterns.timeOfDay.filter(d => d.count > 0)}>
                                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                                  <XAxis 
                                    dataKey="hour" 
                                    fontSize={12}
                                    tickLine={false}
                                    tickFormatter={(value) => `${value}:00`}
                                    className="text-muted-foreground"
                                  />
                                  <YAxis 
                                    fontSize={12}
                                    tickLine={false}
                                    className="text-muted-foreground"
                                  />
                                  <Tooltip 
                                    contentStyle={{ 
                                      backgroundColor: 'hsl(var(--card))', 
                                      border: '1px solid hsl(var(--border))',
                                      borderRadius: '8px'
                                    }}
                                    formatter={(value) => [`${value} articles`, 'Read']}
                                    labelFormatter={(value) => `${value}:00`}
                                  />
                                  <Line 
                                    type="monotone" 
                                    dataKey="count" 
                                    stroke="hsl(var(--chart-3))" 
                                    strokeWidth={3}
                                    dot={{ fill: 'hsl(var(--chart-3))', strokeWidth: 2, r: 4 }}
                                  />
                                </RechartsLineChart>
                              </ResponsiveContainer>
                            </div>
                          </Card>

                          <Card className="p-6">
                            <div className="flex items-center gap-2 mb-4">
                              <Calendar className="w-5 h-5 text-purple-500" />
                              <h4 className="font-medium">Weekly Pattern</h4>
                            </div>
                            <div className="h-48">
                              <ResponsiveContainer width="100%" height="100%">
                                <RechartsBarChart data={readingPatterns.dayOfWeek} layout="horizontal">
                                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                                  <XAxis 
                                    type="number"
                                    fontSize={12}
                                    tickLine={false}
                                    className="text-muted-foreground"
                                  />
                                  <YAxis 
                                    type="category"
                                    dataKey="day" 
                                    fontSize={12}
                                    tickLine={false}
                                    width={50}
                                    tickFormatter={(value) => value.slice(0, 3)}
                                    className="text-muted-foreground"
                                  />
                                  <Tooltip 
                                    contentStyle={{ 
                                      backgroundColor: 'hsl(var(--card))', 
                                      border: '1px solid hsl(var(--border))',
                                      borderRadius: '8px'
                                    }}
                                    formatter={(value) => [`${value} articles`, 'Read']}
                                  />
                                  <Bar 
                                    dataKey="count" 
                                    fill="hsl(var(--chart-4))"
                                    radius={[0, 4, 4, 0]}
                                  />
                                </RechartsBarChart>
                              </ResponsiveContainer>
                            </div>
                          </Card>

                          <Card className="p-6">
                            <div className="flex items-center gap-2 mb-4">
                              <PieChart className="w-5 h-5 text-pink-500" />
                              <h4 className="font-medium">Topic Distribution</h4>
                            </div>
                            <div className="h-48">
                              <ResponsiveContainer width="100%" height="100%">
                                <RechartsPieChart>
                                  <Pie
                                    data={readingPatterns.tagDistribution}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={30}
                                    outerRadius={80}
                                    paddingAngle={2}
                                    dataKey="value"
                                  >
                                    {readingPatterns.tagDistribution.map((entry, index) => (
                                      <Cell 
                                        key={`cell-${index}`} 
                                        fill={`hsl(${(index * 45) % 360}, 70%, 60%)`} 
                                      />
                                    ))}
                                  </Pie>
                                  <Tooltip 
                                    contentStyle={{ 
                                      backgroundColor: 'hsl(var(--card))', 
                                      border: '1px solid hsl(var(--border))',
                                      borderRadius: '8px'
                                    }}
                                    formatter={(value) => [`${value} articles`, 'Count']}
                                  />
                                  <Legend 
                                    verticalAlign="bottom" 
                                    height={36}
                                    fontSize={12}
                                    wrapperStyle={{ fontSize: '12px' }}
                                  />
                                </RechartsPieChart>
                              </ResponsiveContainer>
                            </div>
                          </Card>
                        </div>

                        {/* Monthly Trend */}
                        <Card className="p-6 mb-6">
                          <div className="flex items-center gap-2 mb-4">
                            <TrendingUp className="w-5 h-5 text-blue-600" />
                            <h4 className="font-medium">12-Month Reading Trend</h4>
                          </div>
                          <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                              <RechartsLineChart data={readingPatterns.monthlyTrend}>
                                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                                <XAxis 
                                  dataKey="month" 
                                  fontSize={12}
                                  tickLine={false}
                                  className="text-muted-foreground"
                                />
                                <YAxis 
                                  yAxisId="articles"
                                  fontSize={12}
                                  tickLine={false}
                                  className="text-muted-foreground"
                                />
                                <YAxis 
                                  yAxisId="time"
                                  orientation="right"
                                  fontSize={12}
                                  tickLine={false}
                                  className="text-muted-foreground"
                                />
                                <Tooltip 
                                  contentStyle={{ 
                                    backgroundColor: 'hsl(var(--card))', 
                                    border: '1px solid hsl(var(--border))',
                                    borderRadius: '8px'
                                  }}
                                />
                                <Legend />
                                <Line 
                                  yAxisId="articles"
                                  type="monotone" 
                                  dataKey="articles" 
                                  stroke="hsl(var(--primary))" 
                                  strokeWidth={3}
                                  dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 5 }}
                                  name="Articles Read"
                                />
                                <Line 
                                  yAxisId="time"
                                  type="monotone" 
                                  dataKey="readingTime" 
                                  stroke="hsl(var(--chart-2))" 
                                  strokeWidth={3}
                                  dot={{ fill: 'hsl(var(--chart-2))', strokeWidth: 2, r: 5 }}
                                  name="Reading Time (min)"
                                />
                              </RechartsLineChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>

                        {/* Reading Habit Insights & Recommendations */}
                        {readingInsights.length > 0 && (
                          <Card className="p-6 mb-6">
                            <div className="flex items-center gap-2 mb-6">
                              <Lightbulb className="w-5 h-5 text-amber-500" />
                              <h4 className="font-medium">Reading Habit Insights & Recommendations</h4>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {readingInsights.map((insight, index) => {
                                const IconComponent = {
                                  Clock,
                                  Calendar,
                                  Zap,
                                  Brain,
                                  Globe,
                                  Trophy,
                                  BookOpen,
                                  Compass,
                                  Target,
                                  TrendingUp
                                }[insight.icon] || BookOpen

                                return (
                                  <Card key={index} className="p-4 border-l-4 border-l-primary/20 hover:border-l-primary/40 transition-colors">
                                    <div className="flex items-start gap-3">
                                      <div className={`p-2 rounded-lg ${
                                        insight.type === 'achievement' ? 'bg-yellow-500/10' :
                                        insight.type === 'habit' ? 'bg-blue-500/10' :
                                        insight.type === 'recommendation' ? 'bg-green-500/10' :
                                        'bg-purple-500/10'
                                      }`}>
                                        <IconComponent className={`w-4 h-4 ${insight.color}`} />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                          <h5 className="font-medium text-sm">{insight.title}</h5>
                                          {insight.metric && (
                                            <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                                              {insight.metric}
                                            </Badge>
                                          )}
                                        </div>
                                        <p className="text-xs text-muted-foreground leading-relaxed">
                                          {insight.description}
                                        </p>
                                        {insight.actionable && (
                                          <div className="mt-2">
                                            <Badge variant="secondary" className="text-xs">
                                              💡 Actionable
                                            </Badge>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </Card>
                                )
                              })}
                            </div>
                            
                            {/* Quick Action Suggestions */}
                            <div className="mt-6 pt-4 border-t">
                              <h5 className="font-medium text-sm mb-3 flex items-center gap-2">
                                <Target className="w-4 h-4 text-green-500" />
                                Quick Actions to Improve Your Reading
                              </h5>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="justify-start text-left h-auto py-2"
                                  onClick={() => setActiveTab('organize')}
                                >
                                  <BookmarkPlus className="w-4 h-4 mr-2 text-blue-500" />
                                  <div>
                                    <div className="font-medium text-xs">Organize Content</div>
                                    <div className="text-xs text-muted-foreground">Add tags and bookmarks</div>
                                  </div>
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="justify-start text-left h-auto py-2"
                                  onClick={() => setActiveTab('notes')}
                                >
                                  <Edit className="w-4 h-4 mr-2 text-purple-500" />
                                  <div>
                                    <div className="font-medium text-xs">Take Notes</div>
                                    <div className="text-xs text-muted-foreground">Capture key insights</div>
                                  </div>
                                </Button>
                              </div>
                            </div>
                          </Card>
                        )}

                        {/* Reading Goals Progress */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <Card className="p-6">
                            <div className="flex items-center gap-2 mb-4">
                              <Target className="w-5 h-5 text-green-500" />
                              <h4 className="font-medium">Reading Goals</h4>
                            </div>
                            <div className="space-y-4">
                              <div>
                                <div className="flex justify-between text-sm mb-2">
                                  <span>Weekly Goal (5 articles)</span>
                                  <span className="font-semibold">{Math.min(readingStats.articlesRead, 5)}/5</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-3">
                                  <div 
                                    className="bg-green-500 h-3 rounded-full transition-all duration-500"
                                    style={{ width: `${Math.min(100, (readingStats.articlesRead / 5) * 100)}%` }}
                                  />
                                </div>
                              </div>
                              
                              <div>
                                <div className="flex justify-between text-sm mb-2">
                                  <span>Monthly Goal (20 articles)</span>
                                  <span className="font-semibold">{Math.min(readingStats.articlesRead, 20)}/20</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-3">
                                  <div 
                                    className="bg-blue-500 h-3 rounded-full transition-all duration-500"
                                    style={{ width: `${Math.min(100, (readingStats.articlesRead / 20) * 100)}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </Card>

                          <Card className="p-6">
                            <div className="flex items-center gap-2 mb-4">
                              <BarChart3 className="w-5 h-5 text-orange-500" />
                              <h4 className="font-medium">Quick Stats</h4>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="text-center p-3 bg-muted/50 rounded-lg">
                                <p className="text-2xl font-bold text-primary">{readingStats.articlesRead}</p>
                                <p className="text-xs text-muted-foreground">Total Articles</p>
                              </div>
                              <div className="text-center p-3 bg-muted/50 rounded-lg">
                                <p className="text-2xl font-bold text-blue-500">{readingStats.totalReadingTime}m</p>
                                <p className="text-xs text-muted-foreground">Total Time</p>
                              </div>
                              <div className="text-center p-3 bg-muted/50 rounded-lg">
                                <p className="text-2xl font-bold text-green-500">{readingStats.streak}</p>
                                <p className="text-xs text-muted-foreground">Day Streak</p>
                              </div>
                              <div className="text-center p-3 bg-muted/50 rounded-lg">
                                <p className="text-2xl font-bold text-purple-500">{readingStats.topTags.length}</p>
                                <p className="text-xs text-muted-foreground">Top Topics</p>
                              </div>
                            </div>
                          </Card>
                        </div>
                      </div>

                      {/* Reading History Summary */}
                      <div>
                        <h4 className="font-medium mb-3">Recent Activity</h4>
                        {readingHistory.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {readingHistory.slice(0, 4).map((item) => (
                              <Card key={item._id} className="p-3 hover:bg-muted/50 transition-colors">
                                <h5 className="font-medium text-sm mb-1 line-clamp-1">{item.title}</h5>
                                <p className="text-xs text-muted-foreground mb-2">
                                  {new Date(item.read_at).toLocaleDateString()}
                                </p>
                                {item.tags && item.tags.length > 0 && (
                                  <div className="flex gap-1 flex-wrap">
                                    {item.tags.slice(0, 2).map((tag, tagIndex) => (
                                      <Badge key={tagIndex} variant="outline" className="text-xs px-1 py-0">
                                        {tag}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-muted-foreground">
                            <BarChart3 className="w-8 h-8 mx-auto mb-3 opacity-50" />
                            <p className="text-sm">Start reading to see your activity!</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </TabsContent>
                )}
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* Features Preview */}
        {!extractedContent && (
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mt-16">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Smart Extraction
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Automatically extract clean, readable content from any webpage, removing ads and distractions.
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="w-5 h-5 text-secondary" />
                  Advanced Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {isAuthenticated 
                    ? 'Get AI-powered analysis including key points, quotes, viewpoints, and related topics.'
                    : 'Sign in to unlock advanced analysis features with persistent storage.'
                  }
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="w-5 h-5 text-accent" />
                  Reading History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {isAuthenticated 
                    ? 'Persistent reading history saved to your account with full article content and analysis.'
                    : 'Basic local history tracking. Sign in for persistent cloud storage.'
                  }
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

export default HomePage