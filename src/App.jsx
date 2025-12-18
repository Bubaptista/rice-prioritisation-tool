import React, { useState, useMemo, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { useAuth } from './AuthContext';
import { 
  saveInitiatives, 
  loadInitiatives,
  createProject,
  getOwnedProjects,
  getSharedProjects,
  inviteToProject,
  removeFromProject,
  deleteProject,
  saveProjectInitiatives,
  loadProject,
  subscribeToProject
} from './firestoreService';

// Quarter options for timeline planning
const quarterOptions = [
  { value: 'q1-start', label: 'Beginning Q1', quarter: 1, position: 0 },
  { value: 'q1-mid', label: 'Mid Q1', quarter: 1, position: 0.33 },
  { value: 'q1-end', label: 'End of Q1', quarter: 1, position: 0.66 },
  { value: 'q2-start', label: 'Beginning Q2', quarter: 2, position: 1 },
  { value: 'q2-mid', label: 'Mid Q2', quarter: 2, position: 1.33 },
  { value: 'q2-end', label: 'End of Q2', quarter: 2, position: 1.66 },
  { value: 'q3-start', label: 'Beginning Q3', quarter: 3, position: 2 },
  { value: 'q3-mid', label: 'Mid Q3', quarter: 3, position: 2.33 },
  { value: 'q3-end', label: 'End of Q3', quarter: 3, position: 2.66 },
  { value: 'q4-start', label: 'Beginning Q4', quarter: 4, position: 3 },
  { value: 'q4-mid', label: 'Mid Q4', quarter: 4, position: 3.33 },
  { value: 'q4-end', label: 'End of Q4', quarter: 4, position: 3.66 },
];

// Sample initial data
const initialInitiatives = [
  {
    id: 1,
    title: 'Mobile App Redesign',
    description: 'Complete overhaul of the mobile experience with new navigation patterns',
    reach: 5000,
    impact: 3,
    confidence: 80,
    effort: 8,
    tags: ['mobile', 'ux'],
    owner: 'Sarah Chen',
    team: 'Product',
    status: 'planning',
    discoveryStart: 'q1-start',
    discoveryEnd: 'q1-mid',
    buildStart: 'q1-mid',
    buildEnd: 'q2-mid',
    deliveryDate: '15-06-2024',
    comments: [
      { id: 1, author: 'Alex P.', text: 'High priority for Q2', timestamp: '2 days ago' }
    ],
    createdAt: '2024-01-15'
  },
  {
    id: 2,
    title: 'API Rate Limiting',
    description: 'Implement intelligent rate limiting to improve system stability',
    reach: 2000,
    impact: 2,
    confidence: 90,
    effort: 3,
    tags: ['backend', 'infrastructure'],
    owner: 'Mike Johnson',
    team: 'Engineering',
    status: 'ready',
    discoveryStart: 'q1-start',
    discoveryEnd: 'q1-mid',
    buildStart: 'q1-mid',
    buildEnd: 'q1-end',
    deliveryDate: '31-03-2024',
    comments: [],
    createdAt: '2024-01-18'
  },
  {
    id: 3,
    title: 'User Onboarding Flow',
    description: 'Streamlined onboarding with interactive tutorials and progress tracking',
    reach: 8000,
    impact: 3,
    confidence: 70,
    effort: 5,
    tags: ['ux', 'growth'],
    owner: 'Sarah Chen',
    team: 'Growth',
    status: 'planning',
    discoveryStart: 'q1-end',
    discoveryEnd: 'q2-start',
    buildStart: 'q2-start',
    buildEnd: 'q2-end',
    deliveryDate: '30-06-2024',
    comments: [
      { id: 1, author: 'Jordan K.', text: 'Can we add gamification?', timestamp: '1 day ago' }
    ],
    createdAt: '2024-01-20'
  },
  {
    id: 4,
    title: 'Dark Mode Support',
    description: 'System-wide dark mode with automatic detection and manual toggle',
    reach: 12000,
    impact: 1,
    confidence: 95,
    effort: 4,
    tags: ['ux', 'frontend'],
    owner: 'Lisa Park',
    team: 'Engineering',
    status: 'in-progress',
    discoveryStart: 'q1-start',
    discoveryEnd: 'q1-start',
    buildStart: 'q1-start',
    buildEnd: 'q1-mid',
    deliveryDate: '15-02-2024',
    comments: [],
    createdAt: '2024-01-22'
  },
  {
    id: 5,
    title: 'Advanced Analytics Dashboard',
    description: 'Real-time analytics with customizable widgets and export capabilities',
    reach: 3000,
    impact: 3,
    confidence: 60,
    effort: 12,
    tags: ['analytics', 'enterprise'],
    owner: 'Mike Johnson',
    team: 'Data',
    status: 'planning',
    discoveryStart: 'q2-mid',
    discoveryEnd: 'q3-start',
    buildStart: 'q3-start',
    buildEnd: 'q4-mid',
    deliveryDate: '15-11-2024',
    comments: [],
    createdAt: '2024-01-25'
  }
];

// Default teams
const defaultTeams = ['Product', 'Engineering', 'Design', 'Growth', 'Data', 'Marketing'];

const calculateRICE = (reach, impact, confidence, effort) => {
  if (effort === 0) return 0;
  return Math.round((reach * impact * (confidence / 100)) / effort);
};

const impactLabels = {
  0.25: 'Minimal',
  0.5: 'Low',
  1: 'Medium',
  2: 'High',
  3: 'Massive'
};

const impactValues = {
  'Minimal': 0.25,
  'Low': 0.5,
  'Medium': 1,
  'High': 2,
  'Massive': 3
};

const statusConfig = {
  'planning': { label: 'Planning', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.1)' },
  'ready': { label: 'Ready', color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)' },
  'in-progress': { label: 'In Progress', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
  'done': { label: 'Done', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)' }
};

const getQuarterPosition = (quarterValue) => {
  const option = quarterOptions.find(q => q.value === quarterValue);
  return option ? option.position : 0;
};

const getQuarterFromPosition = (position) => {
  let closest = quarterOptions[0];
  let minDiff = Math.abs(position - closest.position);
  for (const option of quarterOptions) {
    const diff = Math.abs(position - option.position);
    if (diff < minDiff) {
      minDiff = diff;
      closest = option;
    }
  }
  return closest.value;
};

export default function RICEPrioritisationTool({ darkMode, setDarkMode }) {
  const { currentUser, logout } = useAuth();
  
  // Initialize with empty array, will load from Firestore
  const [initiatives, setInitiatives] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [teams, setTeams] = useState(defaultTeams);

  const [view, setView] = useState('list');
  const [sortBy, setSortBy] = useState('rice');
  const [filterTag, setFilterTag] = useState('all');
  const [filterTeam, setFilterTeam] = useState('all');
  const [selectedInitiative, setSelectedInitiative] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNewInitiative, setIsNewInitiative] = useState(false);
  const [showTooltip, setShowTooltip] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [notification, setNotification] = useState(null);
  const [hoveredBubble, setHoveredBubble] = useState(null);
  const [draggedInitiative, setDraggedInitiative] = useState(null);
  const [dragType, setDragType] = useState(null);
  
  // Project/Sharing state
  const [projects, setProjects] = useState([]);
  const [sharedProjects, setSharedProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null); // null = personal, or project object
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [isManageTeamsOpen, setIsManageTeamsOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [projectUnsubscribe, setProjectUnsubscribe] = useState(null);
  
  const fileInputRef = useRef(null);
  const timelineRef = useRef(null);

  // Load projects list when user logs in
  useEffect(() => {
    async function fetchProjects() {
      if (currentUser?.uid && currentUser?.email) {
        const owned = await getOwnedProjects(currentUser.uid);
        const shared = await getSharedProjects(currentUser.email);
        setProjects(owned);
        setSharedProjects(shared);
      }
    }
    fetchProjects();
  }, [currentUser?.uid, currentUser?.email]);

  // Load initiatives based on current context (personal or project)
  useEffect(() => {
    async function fetchData() {
      if (!currentUser?.uid) return;
      
      setIsLoading(true);
      
      // Unsubscribe from previous project listener
      if (projectUnsubscribe) {
        projectUnsubscribe();
        setProjectUnsubscribe(null);
      }
      
      if (currentProject) {
        // Load project data and subscribe to real-time updates
        const projectData = await loadProject(currentProject.id);
        if (projectData?.initiatives) {
          setInitiatives(projectData.initiatives);
        } else {
          setInitiatives([]);
        }
        
        // Subscribe to real-time updates for this project
        const unsubscribe = subscribeToProject(currentProject.id, (updatedProject) => {
          setInitiatives(updatedProject.initiatives || []);
          // Update current project info (e.g., invited emails)
          setCurrentProject(updatedProject);
        });
        setProjectUnsubscribe(() => unsubscribe);
      } else {
        // Load personal initiatives
        const data = await loadInitiatives(currentUser.uid);
        if (data && data.length > 0) {
          setInitiatives(data);
        } else {
          setInitiatives(initialInitiatives);
        }
      }
      
      setIsLoading(false);
    }
    fetchData();
    
    // Cleanup subscription on unmount
    return () => {
      if (projectUnsubscribe) {
        projectUnsubscribe();
      }
    };
  }, [currentUser?.uid, currentProject?.id]);

  // Save initiatives to Firestore whenever they change
  useEffect(() => {
    if (!currentUser?.uid || isLoading) return;
    
    if (currentProject) {
      // Save to project
      if (initiatives.length >= 0) {
        saveProjectInitiatives(currentProject.id, initiatives);
      }
    } else {
      // Save to personal
      if (initiatives.length > 0) {
        saveInitiatives(currentUser.uid, initiatives);
      }
    }
  }, [initiatives, currentUser?.uid, currentProject?.id, isLoading]);

  // Save dark mode preference to localStorage (this can stay local)
  useEffect(() => {
    try {
      localStorage.setItem('rice-darkMode', JSON.stringify(darkMode));
    } catch (e) {
      console.error('Error saving dark mode:', e);
    }
  }, [darkMode]);

  const theme = {
    dark: {
      bg: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)',
      cardBg: 'rgba(255,255,255,0.03)',
      cardBorder: 'rgba(255,255,255,0.06)',
      headerBg: 'rgba(0,0,0,0.2)',
      text: '#fff',
      textSecondary: 'rgba(255,255,255,0.7)',
      textMuted: 'rgba(255,255,255,0.5)',
      inputBg: 'rgba(255,255,255,0.05)',
      inputBorder: 'rgba(255,255,255,0.1)',
      modalBg: '#1a1a2e',
      chartBg: 'rgba(255,255,255,0.02)',
      chartGrid: 'rgba(255,255,255,0.06)',
      sweetSpot: 'rgba(99, 102, 241, 0.08)'
    },
    light: {
      bg: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)',
      cardBg: 'rgba(255,255,255,0.8)',
      cardBorder: 'rgba(0,0,0,0.08)',
      headerBg: 'rgba(255,255,255,0.9)',
      text: '#1e293b',
      textSecondary: '#475569',
      textMuted: '#94a3b8',
      inputBg: 'rgba(0,0,0,0.03)',
      inputBorder: 'rgba(0,0,0,0.1)',
      modalBg: '#ffffff',
      chartBg: 'rgba(0,0,0,0.02)',
      chartGrid: 'rgba(0,0,0,0.08)',
      sweetSpot: 'rgba(99, 102, 241, 0.12)'
    }
  };

  const t = darkMode ? theme.dark : theme.light;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    reach: 1000,
    impact: 2,
    confidence: 80,
    effort: 5,
    tags: [],
    owner: '',
    team: 'Product',
    status: 'planning',
    discoveryStart: 'q1-start',
    discoveryEnd: 'q1-mid',
    buildStart: 'q1-mid',
    buildEnd: 'q2-end',
    deliveryDate: ''
  });

  const allTags = useMemo(() => {
    const tags = new Set();
    initiatives.forEach(i => i.tags.forEach(tag => tags.add(tag)));
    return Array.from(tags);
  }, [initiatives]);

  // Get all unique teams from initiatives
  const allTeams = useMemo(() => {
    const teamsFromInitiatives = new Set(initiatives.map(i => i.team).filter(Boolean));
    // Combine with default teams
    teams.forEach(t => teamsFromInitiatives.add(t));
    return Array.from(teamsFromInitiatives).sort();
  }, [initiatives, teams]);

  const sortedInitiatives = useMemo(() => {
    let filtered = initiatives;
    
    // Filter by tag
    if (filterTag !== 'all') {
      filtered = filtered.filter(i => i.tags.includes(filterTag));
    }
    
    // Filter by team
    if (filterTeam !== 'all') {
      filtered = filtered.filter(i => i.team === filterTeam);
    }

    return [...filtered].sort((a, b) => {
      const riceA = calculateRICE(a.reach, a.impact, a.confidence, a.effort);
      const riceB = calculateRICE(b.reach, b.impact, b.confidence, b.effort);
      switch (sortBy) {
        case 'rice': return riceB - riceA;
        case 'reach': return b.reach - a.reach;
        case 'impact': return b.impact - a.impact;
        case 'confidence': return b.confidence - a.confidence;
        case 'effort': return a.effort - b.effort;
        default: return riceB - riceA;
      }
    });
  }, [initiatives, sortBy, filterTag, filterTeam]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const openNewInitiative = () => {
    setFormData({
      title: '',
      description: '',
      reach: 1000,
      impact: 2,
      confidence: 80,
      effort: 5,
      tags: [],
      owner: '',
      team: teams[0] || 'Product',
      status: 'planning',
      discoveryStart: 'q1-start',
      discoveryEnd: 'q1-mid',
      buildStart: 'q1-mid',
      buildEnd: 'q2-end',
      deliveryDate: ''
    });
    setIsNewInitiative(true);
    setIsModalOpen(true);
  };

  const openEditInitiative = (initiative) => {
    // Handle legacy data that might have old quarterStart/quarterEnd fields
    const updatedInitiative = {
      ...initiative,
      discoveryStart: initiative.discoveryStart || initiative.quarterStart || 'q1-start',
      discoveryEnd: initiative.discoveryEnd || initiative.quarterStart || 'q1-mid',
      buildStart: initiative.buildStart || initiative.quarterStart || 'q1-mid',
      buildEnd: initiative.buildEnd || initiative.quarterEnd || 'q2-end',
    };
    setFormData(updatedInitiative);
    setSelectedInitiative(initiative);
    setIsNewInitiative(false);
    setIsModalOpen(true);
  };

  const saveInitiative = () => {
    if (!formData.title.trim()) {
      showNotification('Please enter a title', 'error');
      return;
    }
    if (!formData.team) {
      showNotification('Please select a team', 'error');
      return;
    }
    // Validate discovery dates
    const discoveryStartPos = getQuarterPosition(formData.discoveryStart);
    const discoveryEndPos = getQuarterPosition(formData.discoveryEnd);
    if (discoveryEndPos < discoveryStartPos) {
      showNotification('Discovery end must be after discovery start', 'error');
      return;
    }
    // Validate build dates
    const buildStartPos = getQuarterPosition(formData.buildStart);
    const buildEndPos = getQuarterPosition(formData.buildEnd);
    if (buildEndPos < buildStartPos) {
      showNotification('Build end must be after build start', 'error');
      return;
    }
    // Validate build starts after discovery
    if (buildStartPos < discoveryEndPos) {
      showNotification('Build should start after discovery ends', 'error');
      return;
    }
    if (isNewInitiative) {
      const newInit = {
        ...formData,
        id: Date.now(),
        comments: [],
        createdAt: new Date().toISOString().split('T')[0]
      };
      setInitiatives([...initiatives, newInit]);
      showNotification('Initiative created successfully!');
    } else {
      setInitiatives(initiatives.map(i =>
        i.id === selectedInitiative.id
          ? { ...formData, id: i.id, comments: i.comments, createdAt: i.createdAt }
          : i
      ));
      showNotification('Initiative updated successfully!');
    }
    setIsModalOpen(false);
  };

  const deleteInitiative = (id) => {
    setInitiatives(initiatives.filter(i => i.id !== id));
    setIsModalOpen(false);
    showNotification('Initiative deleted');
  };

  const resetToSampleData = () => {
    if (window.confirm('This will delete all your data and restore sample initiatives. Are you sure?')) {
      setInitiatives(initialInitiatives);
      showNotification('Data reset to sample initiatives');
    }
  };

  const clearAllData = () => {
    if (window.confirm('This will delete ALL initiatives. Are you sure?')) {
      setInitiatives([]);
      showNotification('All initiatives cleared');
    }
  };

  const addComment = (initiativeId) => {
    if (!newComment.trim()) return;
    setInitiatives(initiatives.map(i => {
      if (i.id === initiativeId) {
        return {
          ...i,
          comments: [...i.comments, {
            id: Date.now(),
            author: 'You',
            text: newComment,
            timestamp: 'Just now'
          }]
        };
      }
      return i;
    }));
    setNewComment('');
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        const importedInitiatives = jsonData.map((row, index) => {
          const impact = typeof row.Impact === 'string'
            ? (impactValues[row.Impact] || 1)
            : (row.Impact || 1);
          return {
            id: Date.now() + index,
            title: row.Title || row.title || `Initiative ${index + 1}`,
            description: row.Description || row.description || '',
            reach: parseInt(row.Reach || row.reach) || 1000,
            impact: impact,
            confidence: parseInt(row.Confidence || row.confidence) || 80,
            effort: parseFloat(row.Effort || row.effort) || 5,
            tags: (row.Tags || row.tags || '').split(',').map(tag => tag.trim().toLowerCase()).filter(tag => tag),
            owner: row.Owner || row.owner || '',
            team: row.Team || row.team || 'Product',
            status: (row.Status || row.status || 'planning').toLowerCase().replace(' ', '-'),
            discoveryStart: row['Discovery Start'] || row.discoveryStart || 'q1-start',
            discoveryEnd: row['Discovery End'] || row.discoveryEnd || 'q1-mid',
            buildStart: row['Build Start'] || row.buildStart || 'q1-mid',
            buildEnd: row['Build End'] || row.buildEnd || 'q2-end',
            deliveryDate: row['Delivery Date'] || row.deliveryDate || '',
            comments: [],
            createdAt: new Date().toISOString().split('T')[0]
          };
        });
        setInitiatives([...initiatives, ...importedInitiatives]);
        showNotification(`Successfully imported ${importedInitiatives.length} initiatives!`);
      } catch (error) {
        console.error('Import error:', error);
        showNotification('Error importing file. Please check the format.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
    event.target.value = '';
  };

  const downloadTemplate = () => {
    const template = [{
      Title: 'Example Initiative',
      Description: 'Description of the initiative',
      Team: 'Product',
      Reach: 5000,
      Impact: 'High',
      Confidence: 80,
      Effort: 5,
      Tags: 'frontend, ux',
      Owner: 'John Doe',
      Status: 'planning',
      'Discovery Start': 'q1-start',
      'Discovery End': 'q1-mid',
      'Build Start': 'q1-mid',
      'Build End': 'q2-mid',
      'Delivery Date': '15-06-2024'
    }];
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Initiatives');
    XLSX.writeFile(wb, 'rice-initiatives-template.xlsx');
    showNotification('Template downloaded!');
  };

  const exportRoadmap = () => {
    const data = sortedInitiatives.map(i => ({
      Title: i.title,
      Description: i.description,
      Team: i.team || '',
      'RICE Score': calculateRICE(i.reach, i.impact, i.confidence, i.effort),
      Reach: i.reach,
      Impact: impactLabels[i.impact],
      Confidence: `${i.confidence}%`,
      Effort: `${i.effort} person-weeks`,
      Status: statusConfig[i.status].label,
      Owner: i.owner,
      Tags: i.tags.join(', '),
      'Discovery Start': quarterOptions.find(q => q.value === (i.discoveryStart || i.quarterStart))?.label || '',
      'Discovery End': quarterOptions.find(q => q.value === (i.discoveryEnd || i.quarterStart))?.label || '',
      'Build Start': quarterOptions.find(q => q.value === (i.buildStart || i.quarterStart))?.label || '',
      'Build End': quarterOptions.find(q => q.value === (i.buildEnd || i.quarterEnd))?.label || '',
      'Delivery Date': i.deliveryDate
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Roadmap');
    XLSX.writeFile(wb, 'roadmap-export.xlsx');
    showNotification('Roadmap exported successfully!');
  };

  const handleTimelineDragStart = (e, initiative, type, phase = null) => {
    e.stopPropagation();
    setDraggedInitiative({ ...initiative, phase });
    setDragType(type);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleTimelineDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleTimelineDrop = (e) => {
    e.preventDefault();
    if (!draggedInitiative || !timelineRef.current) return;
    
    const timelineRect = timelineRef.current.getBoundingClientRect();
    const labelWidth = 250;
    const dropX = e.clientX - timelineRect.left - labelWidth;
    const timelineWidth = timelineRect.width - labelWidth;
    const position = Math.max(0, Math.min(3.66, (dropX / timelineWidth) * 4));
    const newQuarter = getQuarterFromPosition(position);
    const phase = draggedInitiative.phase; // 'discovery' or 'build'
    
    setInitiatives(initiatives.map(i => {
      if (i.id === draggedInitiative.id) {
        // Handle legacy data
        const discStart = i.discoveryStart || i.quarterStart || 'q1-start';
        const discEnd = i.discoveryEnd || i.quarterStart || 'q1-mid';
        const bldStart = i.buildStart || i.quarterStart || 'q1-mid';
        const bldEnd = i.buildEnd || i.quarterEnd || 'q2-end';
        
        if (phase === 'discovery') {
          if (dragType === 'start') {
            const endPos = getQuarterPosition(discEnd);
            const newStartPos = getQuarterPosition(newQuarter);
            if (newStartPos <= endPos) {
              return { ...i, discoveryStart: newQuarter };
            }
          } else if (dragType === 'end') {
            const startPos = getQuarterPosition(discStart);
            const newEndPos = getQuarterPosition(newQuarter);
            if (newEndPos >= startPos) {
              return { ...i, discoveryEnd: newQuarter };
            }
          } else if (dragType === 'move') {
            const startPos = getQuarterPosition(discStart);
            const endPos = getQuarterPosition(discEnd);
            const duration = endPos - startPos;
            const newStartPos = position;
            const newEndPos = Math.min(3.66, newStartPos + duration);
            return {
              ...i,
              discoveryStart: getQuarterFromPosition(newStartPos),
              discoveryEnd: getQuarterFromPosition(newEndPos)
            };
          }
        } else if (phase === 'build') {
          if (dragType === 'start') {
            const endPos = getQuarterPosition(bldEnd);
            const newStartPos = getQuarterPosition(newQuarter);
            if (newStartPos <= endPos) {
              return { ...i, buildStart: newQuarter };
            }
          } else if (dragType === 'end') {
            const startPos = getQuarterPosition(bldStart);
            const newEndPos = getQuarterPosition(newQuarter);
            if (newEndPos >= startPos) {
              return { ...i, buildEnd: newQuarter };
            }
          } else if (dragType === 'move') {
            const startPos = getQuarterPosition(bldStart);
            const endPos = getQuarterPosition(bldEnd);
            const duration = endPos - startPos;
            const newStartPos = position;
            const newEndPos = Math.min(3.66, newStartPos + duration);
            return {
              ...i,
              buildStart: getQuarterFromPosition(newStartPos),
              buildEnd: getQuarterFromPosition(newEndPos)
            };
          }
        }
      }
      return i;
    }));
    setDraggedInitiative(null);
    setDragType(null);
    showNotification('Timeline updated!');
  };

  const handleTimelineDragEnd = () => {
    setDraggedInitiative(null);
    setDragType(null);
  };

  // Board drag and drop handlers
  const handleBoardDragStart = (e, initiative) => {
    setDraggedInitiative(initiative);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleBoardDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleBoardDrop = (e, newStatus) => {
    e.preventDefault();
    if (!draggedInitiative) return;
    
    if (draggedInitiative.status !== newStatus) {
      setInitiatives(initiatives.map(i => 
        i.id === draggedInitiative.id 
          ? { ...i, status: newStatus }
          : i
      ));
      showNotification(`Moved to ${statusConfig[newStatus].label}`);
    }
    setDraggedInitiative(null);
  };

  const handleBoardDragEnd = () => {
    setDraggedInitiative(null);
  };

  // Show loading screen while fetching data
  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: t.bg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '3px solid rgba(99, 102, 241, 0.2)',
            borderTop: '3px solid #6366f1',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p style={{ color: t.textSecondary, fontSize: '14px' }}>Loading your initiatives...</p>
          <style>{`
            @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          `}</style>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: t.bg,
      fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      color: t.text,
      padding: '0',
      transition: 'all 0.3s ease'
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; }
        input, textarea, select { font-family: inherit; }
        button { font-family: inherit; cursor: pointer; transition: all 0.2s ease; }
        button:hover { transform: translateY(-1px); }
        .initiative-card { transition: all 0.3s ease; }
        .initiative-card:hover { transform: translateY(-2px); box-shadow: 0 20px 60px rgba(0,0,0,0.4); }
        .timeline-bar { cursor: grab; transition: all 0.2s ease; }
        .timeline-bar:hover { filter: brightness(1.1); }
        .timeline-bar:active { cursor: grabbing; }
        .drag-handle { cursor: ew-resize; opacity: 0; transition: opacity 0.2s ease; }
        .timeline-bar:hover .drag-handle { opacity: 1; }
        @keyframes slideIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .notification { animation: slideIn 0.3s ease; }
      `}</style>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".xlsx,.xls,.csv"
        style={{ display: 'none' }}
      />

      {notification && (
        <div className="notification" style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          padding: '14px 24px',
          background: notification.type === 'error'
            ? 'linear-gradient(135deg, #ef4444, #dc2626)'
            : 'linear-gradient(135deg, #10b981, #059669)',
          borderRadius: '12px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
          zIndex: 2000,
          fontSize: '14px',
          fontWeight: '500',
          color: '#fff'
        }}>
          {notification.message}
        </div>
      )}

      <header style={{
        padding: '24px 40px',
        borderBottom: `1px solid ${t.cardBorder}`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: t.headerBg,
        backdropFilter: 'blur(20px)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div>
            <h1 style={{
              fontSize: '24px',
              fontWeight: '700',
              margin: 0,
              background: darkMode
                ? 'linear-gradient(135deg, #fff 0%, rgba(255,255,255,0.7) 100%)'
                : 'linear-gradient(135deg, #1e293b 0%, #475569 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Roadmap & RICE Prioritisation
            </h1>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: t.textMuted }}>
              {initiatives.length} initiatives · {initiatives.filter(i => i.status === 'ready').length} ready
            </p>
          </div>

          {/* Project Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <select
              value={currentProject ? currentProject.id : 'personal'}
              onChange={async (e) => {
                const val = e.target.value;
                if (val === 'personal') {
                  setCurrentProject(null);
                } else if (val === 'new') {
                  setIsProjectModalOpen(true);
                } else {
                  // Find the project
                  const proj = [...projects, ...sharedProjects].find(p => p.id === val);
                  if (proj) {
                    setCurrentProject(proj);
                  }
                }
              }}
              style={{
                padding: '8px 12px',
                background: currentProject ? 'rgba(99, 102, 241, 0.15)' : t.inputBg,
                border: `1px solid ${currentProject ? '#6366f1' : t.inputBorder}`,
                borderRadius: '8px',
                color: currentProject ? '#a5b4fc' : t.text,
                fontSize: '13px',
                fontWeight: '500',
                minWidth: '180px'
              }}
            >
              <option value="personal">📁 My Initiatives</option>
              {projects.length > 0 && (
                <optgroup label="My Projects">
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>📂 {p.name}</option>
                  ))}
                </optgroup>
              )}
              {sharedProjects.length > 0 && (
                <optgroup label="Shared with Me">
                  {sharedProjects.map(p => (
                    <option key={p.id} value={p.id}>👥 {p.name}</option>
                  ))}
                </optgroup>
              )}
              <option value="new">➕ New Project...</option>
            </select>

            {currentProject && currentProject.ownerId === currentUser?.uid && (
              <button
                onClick={() => setIsShareModalOpen(true)}
                style={{
                  padding: '8px 14px',
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '12px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                👥 Share
              </button>
            )}

            {currentProject && currentProject.ownerId !== currentUser?.uid && (
              <span style={{
                padding: '6px 12px',
                background: 'rgba(99, 102, 241, 0.1)',
                borderRadius: '6px',
                fontSize: '11px',
                color: '#a5b4fc'
              }}>
                Shared by {currentProject.ownerEmail}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={() => setDarkMode(!darkMode)}
            style={{
              padding: '10px',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '10px',
              color: t.text,
              width: '42px',
              height: '42px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              padding: '10px 20px',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '10px',
              color: t.text,
              fontSize: '13px',
              fontWeight: '500'
            }}
          >
            📥 Import
          </button>

          <button
            onClick={downloadTemplate}
            style={{
              padding: '10px 20px',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '10px',
              color: t.text,
              fontSize: '13px',
              fontWeight: '500'
            }}
          >
            📋 Template
          </button>

          <button
            onClick={resetToSampleData}
            style={{
              padding: '10px 20px',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '10px',
              color: t.text,
              fontSize: '13px',
              fontWeight: '500'
            }}
            title="Reset to sample data"
          >
            🔄 Reset
          </button>

          <button
            onClick={exportRoadmap}
            style={{
              padding: '10px 20px',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '10px',
              color: t.text,
              fontSize: '13px',
              fontWeight: '500'
            }}
          >
            📤 Export
          </button>

          <button
            onClick={openNewInitiative}
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              border: 'none',
              borderRadius: '10px',
              color: '#fff',
              fontSize: '13px',
              fontWeight: '600',
              boxShadow: '0 4px 20px rgba(99, 102, 241, 0.4)'
            }}
          >
            + Add Initiative
          </button>

          {/* User Info & Logout */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginLeft: '8px',
            paddingLeft: '16px',
            borderLeft: `1px solid ${t.cardBorder}`
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              {currentUser?.photoURL ? (
                <img 
                  src={currentUser.photoURL} 
                  alt="Profile"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    border: `2px solid ${t.cardBorder}`
                  }}
                />
              ) : (
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: '600'
                }}>
                  {currentUser?.email?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <span style={{
                fontSize: '13px',
                color: t.textSecondary,
                maxWidth: '120px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {currentUser?.displayName || currentUser?.email?.split('@')[0] || 'User'}
              </span>
            </div>
            <button
              onClick={logout}
              style={{
                padding: '8px 12px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '8px',
                color: '#f87171',
                fontSize: '12px',
                fontWeight: '500'
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div style={{
        padding: '20px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: `1px solid ${t.cardBorder}`
      }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          {['list', 'chart', 'board', 'timeline'].map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              style={{
                padding: '8px 16px',
                background: view === v ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                border: '1px solid',
                borderColor: view === v ? '#6366f1' : t.inputBorder,
                borderRadius: '8px',
                color: view === v ? '#a5b4fc' : t.textMuted,
                fontSize: '13px',
                fontWeight: '500',
                textTransform: 'capitalize'
              }}
            >
              {v}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              padding: '8px 12px',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '8px',
              color: t.text,
              fontSize: '13px'
            }}
          >
            <option value="rice">Sort: RICE Score</option>
            <option value="reach">Sort: Reach</option>
            <option value="effort">Sort: Effort</option>
          </select>

          <select
            value={filterTag}
            onChange={(e) => setFilterTag(e.target.value)}
            style={{
              padding: '8px 12px',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '8px',
              color: t.text,
              fontSize: '13px'
            }}
          >
            <option value="all">All Tags</option>
            {allTags.map(tag => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>

          <select
            value={filterTeam}
            onChange={(e) => setFilterTeam(e.target.value)}
            style={{
              padding: '8px 12px',
              background: filterTeam !== 'all' ? 'rgba(99, 102, 241, 0.2)' : t.inputBg,
              border: `1px solid ${filterTeam !== 'all' ? '#6366f1' : t.inputBorder}`,
              borderRadius: '8px',
              color: filterTeam !== 'all' ? '#a5b4fc' : t.text,
              fontSize: '13px'
            }}
          >
            <option value="all">All Teams</option>
            {allTeams.map(team => (
              <option key={team} value={team}>{team}</option>
            ))}
          </select>

          <button
            onClick={() => setIsManageTeamsOpen(true)}
            style={{
              padding: '8px 12px',
              background: t.inputBg,
              border: `1px solid ${t.inputBorder}`,
              borderRadius: '8px',
              color: t.textSecondary,
              fontSize: '12px'
            }}
          >
            ⚙️ Teams
          </button>
        </div>
      </div>

      <main style={{ padding: '30px 40px' }}>
        {view === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {sortedInitiatives.map((initiative, index) => {
              const rice = calculateRICE(initiative.reach, initiative.impact, initiative.confidence, initiative.effort);
              const startLabel = quarterOptions.find(q => q.value === initiative.quarterStart)?.label || '';
              const endLabel = quarterOptions.find(q => q.value === initiative.quarterEnd)?.label || '';

              return (
                <div
                  key={initiative.id}
                  className="initiative-card"
                  onClick={() => openEditInitiative(initiative)}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 80px 80px 80px 100px 140px 80px',
                    gap: '16px',
                    padding: '20px',
                    background: t.cardBg,
                    border: `1px solid ${t.cardBorder}`,
                    borderRadius: '14px',
                    cursor: 'pointer',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '600', color: t.text }}>
                      {index < 3 && ['🥇', '🥈', '🥉'][index]} {initiative.title}
                    </h3>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: t.textMuted }}>
                      {initiative.description.substring(0, 60)}...
                    </p>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px', alignItems: 'center' }}>
                      {initiative.team && (
                        <span style={{
                          padding: '3px 10px',
                          background: 'rgba(16, 185, 129, 0.15)',
                          borderRadius: '20px',
                          fontSize: '10px',
                          color: '#6ee7b7',
                          fontWeight: '600'
                        }}>
                          {initiative.team}
                        </span>
                      )}
                      {initiative.tags.map(tag => (
                        <span key={tag} style={{
                          padding: '3px 10px',
                          background: 'rgba(99, 102, 241, 0.15)',
                          borderRadius: '20px',
                          fontSize: '11px',
                          color: '#a5b4fc'
                        }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: t.textMuted }}>Reach</div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: t.text }}>
                      {initiative.reach.toLocaleString()}
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: t.textMuted }}>Impact</div>
                    <div style={{ fontSize: '12px', color: initiative.impact >= 2 ? '#6ee7b7' : t.textSecondary }}>
                      {impactLabels[initiative.impact]}
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: t.textMuted }}>Effort</div>
                    <div style={{ fontSize: '14px', color: initiative.effort <= 4 ? '#6ee7b7' : '#fbbf24' }}>
                      {initiative.effort}w
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: t.textMuted }}>RICE</div>
                    <div style={{ fontSize: '20px', fontWeight: '700', color: '#6366f1' }}>
                      {rice}
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '10px', color: t.textMuted }}>
                      {startLabel.replace('Beginning ', 'B-').replace('Mid ', 'M-').replace('End of ', 'E-')} →{' '}
                      {endLabel.replace('Beginning ', 'B-').replace('Mid ', 'M-').replace('End of ', 'E-')}
                    </div>
                    {initiative.deliveryDate && (
                      <div style={{ fontSize: '10px', color: '#6366f1', marginTop: '2px' }}>
                        📅 {initiative.deliveryDate}
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <span style={{
                      padding: '5px 10px',
                      background: statusConfig[initiative.status].bg,
                      borderRadius: '20px',
                      fontSize: '10px',
                      fontWeight: '500',
                      color: statusConfig[initiative.status].color
                    }}>
                      {statusConfig[initiative.status].label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === 'board' && (
          <div>
            <div style={{
              marginBottom: '16px',
              padding: '12px 16px',
              background: 'rgba(99, 102, 241, 0.1)',
              borderRadius: '10px',
              fontSize: '12px',
              color: t.textSecondary
            }}>
              💡 <strong>Drag and drop</strong> cards between columns to change status.
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
              {Object.entries(statusConfig).map(([status, config]) => (
                <div 
                  key={status} 
                  onDragOver={handleBoardDragOver}
                  onDrop={(e) => handleBoardDrop(e, status)}
                  style={{
                    background: draggedInitiative && draggedInitiative.status !== status 
                      ? `${config.color}15` 
                      : t.chartBg,
                    borderRadius: '16px',
                    padding: '16px',
                    border: draggedInitiative && draggedInitiative.status !== status
                      ? `2px dashed ${config.color}`
                      : `1px solid ${t.cardBorder}`,
                    transition: 'all 0.2s ease',
                    minHeight: '200px'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '16px',
                    paddingBottom: '12px',
                    borderBottom: `1px solid ${t.cardBorder}`
                  }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: config.color }} />
                    <span style={{ fontSize: '13px', fontWeight: '600', color: t.textSecondary }}>
                      {config.label}
                    </span>
                    <span style={{
                      marginLeft: 'auto',
                      padding: '2px 8px',
                      background: t.inputBg,
                      borderRadius: '10px',
                      fontSize: '11px',
                      color: t.textMuted
                    }}>
                      {sortedInitiatives.filter(i => i.status === status).length}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {sortedInitiatives
                      .filter(i => i.status === status)
                      .map(initiative => (
                        <div
                          key={initiative.id}
                          draggable
                          onDragStart={(e) => handleBoardDragStart(e, initiative)}
                          onDragEnd={handleBoardDragEnd}
                          onClick={() => openEditInitiative(initiative)}
                          className="initiative-card"
                          style={{
                            padding: '14px',
                            background: t.cardBg,
                            border: `1px solid ${t.cardBorder}`,
                            borderRadius: '12px',
                            cursor: 'grab',
                            opacity: draggedInitiative?.id === initiative.id ? 0.5 : 1,
                            transition: 'opacity 0.2s ease'
                          }}
                        >
                          <h4 style={{ margin: '0 0 6px 0', fontSize: '13px', fontWeight: '600', color: t.text }}>
                            {initiative.title}
                          </h4>
                          {initiative.team && (
                            <div style={{ marginBottom: '8px' }}>
                              <span style={{
                                padding: '2px 8px',
                                background: 'rgba(16, 185, 129, 0.15)',
                                borderRadius: '10px',
                                fontSize: '10px',
                                color: '#6ee7b7'
                              }}>
                                {initiative.team}
                              </span>
                            </div>
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              {initiative.tags.slice(0, 2).map(tag => (
                                <span key={tag} style={{
                                  padding: '2px 8px',
                                  background: 'rgba(99, 102, 241, 0.15)',
                                  borderRadius: '10px',
                                  fontSize: '10px',
                                  color: '#a5b4fc'
                                }}>
                                  {tag}
                                </span>
                              ))}
                            </div>
                            <span style={{ fontSize: '14px', fontWeight: '700', color: '#6366f1' }}>
                              {calculateRICE(initiative.reach, initiative.impact, initiative.confidence, initiative.effort)}
                            </span>
                          </div>
                          {initiative.deliveryDate && (
                            <div style={{ marginTop: '8px', fontSize: '10px', color: t.textMuted }}>
                              📅 {initiative.deliveryDate}
                            </div>
                          )}
                        </div>
                      ))}
                    
                    {sortedInitiatives.filter(i => i.status === status).length === 0 && (
                      <div style={{
                        padding: '20px',
                        textAlign: 'center',
                        color: t.textMuted,
                        fontSize: '12px',
                        fontStyle: 'italic'
                      }}>
                        Drop here
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'chart' && (
          <div style={{
            background: t.chartBg,
            borderRadius: '20px',
            padding: '30px',
            border: `1px solid ${t.cardBorder}`,
            position: 'relative'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '24px'
            }}>
              <div>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '600', color: t.text }}>
                  Value vs Effort Matrix
                </h3>
                <p style={{ margin: 0, fontSize: '13px', color: t.textMuted }}>
                  Bubble size represents reach · Sweet spot highlighted
                </p>
              </div>
              <div style={{ display: 'flex', gap: '16px', fontSize: '11px', color: t.textMuted }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ef4444' }} />
                  <span>High Value</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f97316' }} />
                  <span>Medium Value</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#eab308' }} />
                  <span>Lower Value</span>
                </div>
              </div>
            </div>

            <div style={{ position: 'relative', height: '500px' }}>
              <div style={{
                position: 'absolute',
                left: '-10px',
                top: '50%',
                transform: 'translateY(-50%) rotate(-90deg)',
                fontSize: '11px',
                fontWeight: '600',
                color: t.textMuted,
                textTransform: 'uppercase',
                letterSpacing: '1px'
              }}>
                VALUE
              </div>

              <svg
                viewBox="0 0 800 420"
                style={{
                  position: 'absolute',
                  left: '70px',
                  right: '20px',
                  top: '20px',
                  bottom: '60px',
                  width: 'calc(100% - 90px)',
                  height: '420px'
                }}
              >
                <path
                  d="M 0 420 Q 200 380, 350 280 Q 500 180, 600 80 Q 700 20, 800 0 L 800 0 L 0 0 Z"
                  fill={t.sweetSpot}
                />
                <path
                  d="M 0 420 Q 200 380, 350 280 Q 500 180, 600 80 Q 700 20, 800 0"
                  fill="none"
                  stroke="rgba(99, 102, 241, 0.3)"
                  strokeWidth="2"
                  strokeDasharray="8 4"
                />

                {[0, 200, 400, 600, 800].map((x) => (
                  <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="420" stroke={t.chartGrid} strokeWidth="1" />
                ))}
                {[0, 105, 210, 315, 420].map((y) => (
                  <line key={`h-${y}`} x1="0" y1={y} x2="800" y2={y} stroke={t.chartGrid} strokeWidth="1" />
                ))}

                {sortedInitiatives.map((initiative) => {
                  const rice = calculateRICE(initiative.reach, initiative.impact, initiative.confidence, initiative.effort);
                  const maxRice = Math.max(...initiatives.map(i => calculateRICE(i.reach, i.impact, i.confidence, i.effort)));
                  const maxReach = Math.max(...initiatives.map(i => i.reach));
                  const maxEffort = Math.max(...initiatives.map(i => i.effort));

                  const x = (initiative.effort / maxEffort) * 700 + 50;
                  const y = 400 - ((rice / maxRice) * 350 + 30);
                  const size = Math.max(20, Math.min(60, (initiative.reach / maxReach) * 60));

                  const valueRatio = rice / maxRice;
                  let fillColor, strokeColor;
                  if (valueRatio > 0.7) {
                    fillColor = 'rgba(239, 68, 68, 0.6)';
                    strokeColor = '#ef4444';
                  } else if (valueRatio > 0.4) {
                    fillColor = 'rgba(249, 115, 22, 0.6)';
                    strokeColor = '#f97316';
                  } else {
                    fillColor = 'rgba(234, 179, 8, 0.6)';
                    strokeColor = '#eab308';
                  }

                  const isHovered = hoveredBubble === initiative.id;

                  return (
                    <g key={initiative.id}>
                      <circle
                        cx={x}
                        cy={y}
                        r={isHovered ? size + 4 : size}
                        fill={fillColor}
                        stroke={strokeColor}
                        strokeWidth={isHovered ? 3 : 2}
                        style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                        onMouseEnter={() => setHoveredBubble(initiative.id)}
                        onMouseLeave={() => setHoveredBubble(null)}
                        onClick={() => openEditInitiative(initiative)}
                      />
                      {isHovered && (
                        <text
                          x={x}
                          y={y - size - 10}
                          textAnchor="middle"
                          fill={t.text}
                          fontSize="12"
                          fontWeight="600"
                          fontFamily="DM Sans"
                        >
                          {initiative.title}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '70px',
                right: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px' }}>
                  {['S', 'M', 'L', 'XL'].map((size, i) => (
                    <div key={size} style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <div style={{ display: 'flex', gap: '2px' }}>
                        {[...Array(i + 1)].map((_, j) => (
                          <svg key={j} width="16" height="20" viewBox="0 0 16 20" fill="#60a5fa">
                            <path d="M8 0 L16 6 L16 20 L0 20 L0 6 Z" />
                          </svg>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{
                  textAlign: 'center',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: t.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  T-SHIRT EFFORT ESTIMATE →
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'timeline' && (
          <div 
            ref={timelineRef}
            onDragOver={handleTimelineDragOver}
            onDrop={handleTimelineDrop}
          >
            <div style={{
              marginBottom: '20px',
              padding: '12px 16px',
              background: 'rgba(99, 102, 241, 0.1)',
              borderRadius: '10px',
              fontSize: '13px',
              color: t.textSecondary,
              display: 'flex',
              gap: '24px',
              alignItems: 'center'
            }}>
              <span>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '3px', marginRight: '6px' }}></span>
                Discovery
              </span>
              <span>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', borderRadius: '3px', marginRight: '6px' }}></span>
                Build (% = Confidence)
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '0',
              marginBottom: '8px',
              marginLeft: '250px'
            }}>
              {['Q1', 'Q2', 'Q3', 'Q4'].map((q, idx) => (
                <div key={q} style={{
                  padding: '12px',
                  textAlign: 'center',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: t.textSecondary,
                  background: t.chartBg,
                  borderLeft: idx > 0 ? `1px solid ${t.cardBorder}` : `1px solid ${t.cardBorder}`,
                  borderTop: `1px solid ${t.cardBorder}`,
                  borderBottom: `1px solid ${t.cardBorder}`,
                  borderRight: idx === 3 ? `1px solid ${t.cardBorder}` : 'none'
                }}>
                  {q} 2024
                </div>
              ))}
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(12, 1fr)',
              gap: '0',
              marginBottom: '16px',
              marginLeft: '250px'
            }}>
              {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, idx) => (
                <div key={idx} style={{
                  padding: '4px',
                  textAlign: 'center',
                  fontSize: '10px',
                  color: t.textMuted,
                  borderLeft: `1px ${idx % 3 === 0 ? 'solid' : 'dashed'} ${t.cardBorder}`,
                  borderRight: idx === 11 ? `1px solid ${t.cardBorder}` : 'none'
                }}>
                  {m}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {sortedInitiatives.map((initiative) => {
                const rice = calculateRICE(initiative.reach, initiative.impact, initiative.confidence, initiative.effort);
                
                // Handle legacy data
                const discoveryStart = initiative.discoveryStart || initiative.quarterStart || 'q1-start';
                const discoveryEnd = initiative.discoveryEnd || initiative.quarterStart || 'q1-mid';
                const buildStart = initiative.buildStart || initiative.quarterStart || 'q1-mid';
                const buildEnd = initiative.buildEnd || initiative.quarterEnd || 'q2-end';
                
                // Discovery bar positions
                const discStartPos = getQuarterPosition(discoveryStart);
                const discEndPos = getQuarterPosition(discoveryEnd);
                const discLeftPercent = (discStartPos / 4) * 100;
                const discWidthPercent = Math.max(((discEndPos - discStartPos + 0.33) / 4) * 100, 4);
                
                // Build bar positions
                const buildStartPos = getQuarterPosition(buildStart);
                const buildEndPos = getQuarterPosition(buildEnd);
                const buildLeftPercent = (buildStartPos / 4) * 100;
                const buildWidthPercent = Math.max(((buildEndPos - buildStartPos + 0.33) / 4) * 100, 4);

                return (
                  <div key={initiative.id} style={{ display: 'flex', alignItems: 'center', minHeight: '50px' }}>
                    <div style={{ width: '250px', paddingRight: '16px', flexShrink: 0 }}>
                      <div
                        onClick={() => openEditInitiative(initiative)}
                        style={{
                          fontSize: '13px',
                          fontWeight: '500',
                          color: t.text,
                          cursor: 'pointer',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {initiative.title}
                      </div>
                      <div style={{ fontSize: '11px', color: t.textMuted, marginTop: '2px' }}>
                        {initiative.team} · RICE: {rice}
                      </div>
                    </div>

                    <div style={{ flex: 1, position: 'relative', height: '50px' }}>
                      {/* Grid lines */}
                      <div style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(12, 1fr)'
                      }}>
                        {[...Array(12)].map((_, idx) => (
                          <div key={idx} style={{
                            borderLeft: `1px ${idx % 3 === 0 ? 'solid' : 'dashed'} ${t.cardBorder}`,
                            borderRight: idx === 11 ? `1px solid ${t.cardBorder}` : 'none'
                          }} />
                        ))}
                      </div>

                      {/* Discovery Bar - Draggable */}
                      <div
                        draggable
                        onDragStart={(e) => handleTimelineDragStart(e, initiative, 'move', 'discovery')}
                        onDragEnd={handleTimelineDragEnd}
                        onClick={() => openEditInitiative(initiative)}
                        style={{
                          position: 'absolute',
                          left: `${discLeftPercent}%`,
                          width: `${discWidthPercent}%`,
                          top: '6px',
                          height: '18px',
                          background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'grab',
                          boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)',
                          transition: 'box-shadow 0.2s ease'
                        }}
                        onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(245, 158, 11, 0.5)'}
                        onMouseLeave={e => e.currentTarget.style.boxShadow = '0 2px 6px rgba(245, 158, 11, 0.3)'}
                      >
                        {/* Left resize handle */}
                        <div
                          draggable
                          onDragStart={(e) => { e.stopPropagation(); handleTimelineDragStart(e, initiative, 'start', 'discovery'); }}
                          style={{
                            width: '6px',
                            height: '100%',
                            cursor: 'ew-resize',
                            background: 'rgba(255,255,255,0.3)',
                            borderRadius: '4px 0 0 4px'
                          }}
                          onClick={e => e.stopPropagation()}
                        />
                        <span style={{
                          fontSize: '9px',
                          color: '#fff',
                          fontWeight: '600',
                          textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          padding: '0 2px',
                          flex: 1,
                          textAlign: 'center'
                        }}>
                          Discovery
                        </span>
                        {/* Right resize handle */}
                        <div
                          draggable
                          onDragStart={(e) => { e.stopPropagation(); handleTimelineDragStart(e, initiative, 'end', 'discovery'); }}
                          style={{
                            width: '6px',
                            height: '100%',
                            cursor: 'ew-resize',
                            background: 'rgba(255,255,255,0.3)',
                            borderRadius: '0 4px 4px 0'
                          }}
                          onClick={e => e.stopPropagation()}
                        />
                      </div>

                      {/* Build Bar - Draggable */}
                      <div
                        draggable
                        onDragStart={(e) => handleTimelineDragStart(e, initiative, 'move', 'build')}
                        onDragEnd={handleTimelineDragEnd}
                        onClick={() => openEditInitiative(initiative)}
                        style={{
                          position: 'absolute',
                          left: `${buildLeftPercent}%`,
                          width: `${buildWidthPercent}%`,
                          top: '28px',
                          height: '18px',
                          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'grab',
                          boxShadow: '0 2px 6px rgba(99, 102, 241, 0.3)',
                          transition: 'box-shadow 0.2s ease'
                        }}
                        onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(99, 102, 241, 0.5)'}
                        onMouseLeave={e => e.currentTarget.style.boxShadow = '0 2px 6px rgba(99, 102, 241, 0.3)'}
                      >
                        {/* Left resize handle */}
                        <div
                          draggable
                          onDragStart={(e) => { e.stopPropagation(); handleTimelineDragStart(e, initiative, 'start', 'build'); }}
                          style={{
                            width: '6px',
                            height: '100%',
                            cursor: 'ew-resize',
                            background: 'rgba(255,255,255,0.3)',
                            borderRadius: '4px 0 0 4px'
                          }}
                          onClick={e => e.stopPropagation()}
                        />
                        <span style={{
                          fontSize: '9px',
                          color: '#fff',
                          fontWeight: '600',
                          textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          padding: '0 2px',
                          flex: 1,
                          textAlign: 'center',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px'
                        }}>
                          Build
                          <span style={{
                            background: 'rgba(255,255,255,0.25)',
                            padding: '1px 4px',
                            borderRadius: '3px',
                            fontSize: '8px'
                          }}>
                            {initiative.confidence}%
                          </span>
                        </span>
                        {/* Right resize handle */}
                        <div
                          draggable
                          onDragStart={(e) => { e.stopPropagation(); handleTimelineDragStart(e, initiative, 'end', 'build'); }}
                          style={{
                            width: '6px',
                            height: '100%',
                            cursor: 'ew-resize',
                            background: 'rgba(255,255,255,0.3)',
                            borderRadius: '0 4px 4px 0'
                          }}
                          onClick={e => e.stopPropagation()}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: '30px', padding: '12px 16px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '10px', fontSize: '12px', color: t.textSecondary }}>
              💡 <strong>Drag to adjust:</strong> Drag bars to move, or drag edges to resize Discovery/Build phases.
            </div>
          </div>
        )}
      </main>

      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: darkMode ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: t.modalBg,
              borderRadius: '20px',
              width: '100%',
              maxWidth: '700px',
              maxHeight: '90vh',
              overflow: 'auto',
              border: `1px solid ${t.cardBorder}`
            }}
          >
            <div style={{
              padding: '24px 28px',
              borderBottom: `1px solid ${t.cardBorder}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: t.text }}>
                {isNewInitiative ? 'New Initiative' : 'Edit Initiative'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  border: 'none',
                  background: t.inputBg,
                  borderRadius: '8px',
                  color: t.textMuted,
                  fontSize: '18px'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ padding: '24px 28px' }}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                  Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Mobile App Redesign"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    background: t.inputBg,
                    border: `1px solid ${t.inputBorder}`,
                    borderRadius: '10px',
                    color: t.text,
                    fontSize: '14px'
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the initiative..."
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    background: t.inputBg,
                    border: `1px solid ${t.inputBorder}`,
                    borderRadius: '10px',
                    color: t.text,
                    fontSize: '14px',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{
                padding: '20px',
                background: darkMode ? 'rgba(99, 102, 241, 0.05)' : 'rgba(99, 102, 241, 0.08)',
                border: '1px solid rgba(99, 102, 241, 0.15)',
                borderRadius: '14px',
                marginBottom: '20px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: t.text }}>RICE Score</h3>
                  <div style={{
                    padding: '8px 16px',
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    borderRadius: '10px',
                    fontSize: '20px',
                    fontWeight: '700',
                    color: '#fff'
                  }}>
                    {calculateRICE(formData.reach, formData.impact, formData.confidence, formData.effort)}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary }}>
                      Reach (users/quarter)
                    </label>
                    <input
                      type="number"
                      value={formData.reach}
                      onChange={e => setFormData({ ...formData, reach: Math.max(0, parseInt(e.target.value) || 0) })}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        background: t.inputBg,
                        border: `1px solid ${t.inputBorder}`,
                        borderRadius: '8px',
                        color: t.text,
                        fontSize: '14px'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary }}>
                      Impact
                    </label>
                    <select
                      value={formData.impact}
                      onChange={e => setFormData({ ...formData, impact: parseFloat(e.target.value) })}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        background: t.inputBg,
                        border: `1px solid ${t.inputBorder}`,
                        borderRadius: '8px',
                        color: t.text,
                        fontSize: '14px'
                      }}
                    >
                      <option value={3}>Massive (3x)</option>
                      <option value={2}>High (2x)</option>
                      <option value={1}>Medium (1x)</option>
                      <option value={0.5}>Low (0.5x)</option>
                      <option value={0.25}>Minimal (0.25x)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary }}>
                      Confidence (%)
                    </label>
                    <input
                      type="number"
                      value={formData.confidence}
                      onChange={e => setFormData({ ...formData, confidence: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
                      min="0"
                      max="100"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        background: t.inputBg,
                        border: `1px solid ${t.inputBorder}`,
                        borderRadius: '8px',
                        color: t.text,
                        fontSize: '14px'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary }}>
                      Effort (person-weeks)
                    </label>
                    <input
                      type="number"
                      value={formData.effort}
                      onChange={e => setFormData({ ...formData, effort: Math.max(0.5, parseFloat(e.target.value) || 0.5) })}
                      min="0.5"
                      step="0.5"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        background: t.inputBg,
                        border: `1px solid ${t.inputBorder}`,
                        borderRadius: '8px',
                        color: t.text,
                        fontSize: '14px'
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{
                padding: '20px',
                background: darkMode ? 'rgba(16, 185, 129, 0.05)' : 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.15)',
                borderRadius: '14px',
                marginBottom: '20px'
              }}>
                <h3 style={{ margin: '0 0 16px 0', fontSize: '14px', fontWeight: '600', color: t.text }}>
                  📅 Timeline Planning
                </h3>
                
                {/* Discovery Section */}
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px', 
                    marginBottom: '12px',
                    paddingBottom: '8px',
                    borderBottom: `1px solid ${t.cardBorder}`
                  }}>
                    <span style={{ 
                      display: 'inline-block', 
                      width: '12px', 
                      height: '12px', 
                      background: 'linear-gradient(135deg, #f59e0b, #d97706)', 
                      borderRadius: '3px' 
                    }}></span>
                    <span style={{ fontSize: '13px', fontWeight: '600', color: '#f59e0b' }}>Discovery Phase</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '11px', fontWeight: '600', color: t.textSecondary }}>
                        Start
                      </label>
                      <select
                        value={formData.discoveryStart || 'q1-start'}
                        onChange={e => setFormData({ ...formData, discoveryStart: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          background: t.inputBg,
                          border: `1px solid ${t.inputBorder}`,
                          borderRadius: '8px',
                          color: t.text,
                          fontSize: '13px'
                        }}
                      >
                        {quarterOptions.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '11px', fontWeight: '600', color: t.textSecondary }}>
                        End
                      </label>
                      <select
                        value={formData.discoveryEnd || 'q1-mid'}
                        onChange={e => setFormData({ ...formData, discoveryEnd: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          background: t.inputBg,
                          border: `1px solid ${t.inputBorder}`,
                          borderRadius: '8px',
                          color: t.text,
                          fontSize: '13px'
                        }}
                      >
                        {quarterOptions.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Build Section */}
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px', 
                    marginBottom: '12px',
                    paddingBottom: '8px',
                    borderBottom: `1px solid ${t.cardBorder}`
                  }}>
                    <span style={{ 
                      display: 'inline-block', 
                      width: '12px', 
                      height: '12px', 
                      background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', 
                      borderRadius: '3px' 
                    }}></span>
                    <span style={{ fontSize: '13px', fontWeight: '600', color: '#818cf8' }}>Build Phase</span>
                    <span style={{ 
                      marginLeft: 'auto', 
                      fontSize: '11px', 
                      color: t.textMuted,
                      background: t.inputBg,
                      padding: '2px 8px',
                      borderRadius: '10px'
                    }}>
                      Confidence: {formData.confidence}%
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '11px', fontWeight: '600', color: t.textSecondary }}>
                        Start
                      </label>
                      <select
                        value={formData.buildStart || 'q1-mid'}
                        onChange={e => setFormData({ ...formData, buildStart: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          background: t.inputBg,
                          border: `1px solid ${t.inputBorder}`,
                          borderRadius: '8px',
                          color: t.text,
                          fontSize: '13px'
                        }}
                      >
                        {quarterOptions.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '11px', fontWeight: '600', color: t.textSecondary }}>
                        End
                      </label>
                      <select
                        value={formData.buildEnd || 'q2-end'}
                        onChange={e => setFormData({ ...formData, buildEnd: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          background: t.inputBg,
                          border: `1px solid ${t.inputBorder}`,
                          borderRadius: '8px',
                          color: t.text,
                          fontSize: '13px'
                        }}
                      >
                        {quarterOptions.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Delivery Date */}
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '11px', fontWeight: '600', color: t.textSecondary }}>
                    Delivery Date
                  </label>
                  <input
                    type="text"
                    value={formData.deliveryDate}
                    onChange={e => setFormData({ ...formData, deliveryDate: e.target.value })}
                    placeholder="DD-MM-YYYY"
                    style={{
                      width: '200px',
                      padding: '8px 12px',
                      background: t.inputBg,
                      border: `1px solid ${t.inputBorder}`,
                      borderRadius: '8px',
                      color: t.text,
                      fontSize: '13px'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                    Team *
                  </label>
                  <select
                    value={formData.team || ''}
                    onChange={e => setFormData({ ...formData, team: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      background: t.inputBg,
                      border: `1px solid ${t.inputBorder}`,
                      borderRadius: '8px',
                      color: t.text,
                      fontSize: '14px'
                    }}
                  >
                    <option value="">Select Team</option>
                    {allTeams.map(team => (
                      <option key={team} value={team}>{team}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                    Owner
                  </label>
                  <input
                    type="text"
                    value={formData.owner}
                    onChange={e => setFormData({ ...formData, owner: e.target.value })}
                    placeholder="e.g., Sarah Chen"
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      background: t.inputBg,
                      border: `1px solid ${t.inputBorder}`,
                      borderRadius: '8px',
                      color: t.text,
                      fontSize: '14px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      background: t.inputBg,
                      border: `1px solid ${t.inputBorder}`,
                      borderRadius: '8px',
                      color: t.text,
                      fontSize: '14px'
                    }}
                  >
                    {Object.entries(statusConfig).map(([key, val]) => (
                      <option key={key} value={key}>{val.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                    Tags
                  </label>
                  <input
                    type="text"
                    value={formData.tags.join(', ')}
                    onChange={e => setFormData({ ...formData, tags: e.target.value.split(',').map(tag => tag.trim().toLowerCase()).filter(tag => tag) })}
                    placeholder="e.g., mobile, ux"
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      background: t.inputBg,
                      border: `1px solid ${t.inputBorder}`,
                      borderRadius: '8px',
                      color: t.text,
                      fontSize: '14px'
                    }}
                  />
                </div>
              </div>

              {!isNewInitiative && selectedInitiative && (
                <div style={{
                  padding: '16px',
                  background: t.chartBg,
                  borderRadius: '12px',
                  border: `1px solid ${t.cardBorder}`
                }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                    Comments ({selectedInitiative.comments.length})
                  </h4>
                  {selectedInitiative.comments.map(comment => (
                    <div key={comment.id} style={{
                      padding: '10px 12px',
                      background: t.inputBg,
                      borderRadius: '8px',
                      marginBottom: '8px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '600', color: '#a5b4fc' }}>{comment.author}</span>
                        <span style={{ fontSize: '11px', color: t.textMuted }}>{comment.timestamp}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: '13px', color: t.textSecondary }}>{comment.text}</p>
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <input
                      type="text"
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      placeholder="Add a comment..."
                      onKeyDown={e => e.key === 'Enter' && addComment(selectedInitiative.id)}
                      style={{
                        flex: 1,
                        padding: '10px 14px',
                        background: t.inputBg,
                        border: `1px solid ${t.inputBorder}`,
                        borderRadius: '8px',
                        color: t.text,
                        fontSize: '13px'
                      }}
                    />
                    <button
                      onClick={() => addComment(selectedInitiative.id)}
                      style={{
                        padding: '10px 16px',
                        background: 'rgba(99, 102, 241, 0.2)',
                        border: '1px solid rgba(99, 102, 241, 0.3)',
                        borderRadius: '8px',
                        color: '#a5b4fc',
                        fontSize: '13px',
                        fontWeight: '500'
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div style={{
              padding: '20px 28px',
              borderTop: `1px solid ${t.cardBorder}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              {!isNewInitiative ? (
                <button
                  onClick={() => deleteInitiative(selectedInitiative.id)}
                  style={{
                    padding: '10px 20px',
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '10px',
                    color: '#f87171',
                    fontSize: '13px',
                    fontWeight: '500'
                  }}
                >
                  Delete
                </button>
              ) : <div />}

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '10px 20px',
                    background: 'transparent',
                    border: `1px solid ${t.inputBorder}`,
                    borderRadius: '10px',
                    color: t.textSecondary,
                    fontSize: '13px',
                    fontWeight: '500'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={saveInitiative}
                  style={{
                    padding: '10px 24px',
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#fff',
                    fontSize: '13px',
                    fontWeight: '600',
                    boxShadow: '0 4px 20px rgba(99, 102, 241, 0.4)'
                  }}
                >
                  {isNewInitiative ? 'Create Initiative' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manage Teams Modal */}
      {isManageTeamsOpen && (
        <div
          onClick={() => setIsManageTeamsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: t.modalBg,
              borderRadius: '16px',
              padding: '24px',
              width: '400px',
              maxHeight: '80vh',
              overflow: 'auto',
              border: `1px solid ${t.cardBorder}`
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: t.text }}>
                Manage Teams
              </h2>
              <button
                onClick={() => setIsManageTeamsOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: t.textMuted,
                  fontSize: '20px',
                  cursor: 'pointer'
                }}
              >
                ×
              </button>
            </div>

            {/* Add new team */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
              <input
                type="text"
                value={newTeamName}
                onChange={e => setNewTeamName(e.target.value)}
                placeholder="New team name..."
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  background: t.inputBg,
                  border: `1px solid ${t.inputBorder}`,
                  borderRadius: '8px',
                  color: t.text,
                  fontSize: '14px'
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && newTeamName.trim()) {
                    if (!teams.includes(newTeamName.trim())) {
                      setTeams([...teams, newTeamName.trim()]);
                      showNotification(`Team "${newTeamName.trim()}" added!`);
                    }
                    setNewTeamName('');
                  }
                }}
              />
              <button
                onClick={() => {
                  if (newTeamName.trim() && !teams.includes(newTeamName.trim())) {
                    setTeams([...teams, newTeamName.trim()]);
                    showNotification(`Team "${newTeamName.trim()}" added!`);
                    setNewTeamName('');
                  }
                }}
                style={{
                  padding: '10px 16px',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: '600'
                }}
              >
                Add
              </button>
            </div>

            {/* Team list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {teams.map(team => {
                const initiativeCount = initiatives.filter(i => i.team === team).length;
                return (
                  <div
                    key={team}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      background: t.cardBg,
                      border: `1px solid ${t.cardBorder}`,
                      borderRadius: '10px'
                    }}
                  >
                    <div>
                      <span style={{ color: t.text, fontSize: '14px', fontWeight: '500' }}>
                        {team}
                      </span>
                      <span style={{ color: t.textMuted, fontSize: '12px', marginLeft: '8px' }}>
                        ({initiativeCount} initiatives)
                      </span>
                    </div>
                    {initiativeCount === 0 && (
                      <button
                        onClick={() => {
                          setTeams(teams.filter(t => t !== team));
                          showNotification(`Team "${team}" removed`);
                        }}
                        style={{
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          borderRadius: '6px',
                          color: '#f87171',
                          fontSize: '11px',
                          padding: '4px 8px',
                          cursor: 'pointer'
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <p style={{ marginTop: '16px', fontSize: '12px', color: t.textMuted }}>
              💡 Teams with initiatives cannot be removed. Reassign initiatives first.
            </p>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {isProjectModalOpen && (
        <div
          onClick={() => setIsProjectModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: t.modalBg,
              borderRadius: '16px',
              padding: '24px',
              width: '450px',
              border: `1px solid ${t.cardBorder}`
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: t.text }}>
                Create New Project
              </h2>
              <button
                onClick={() => setIsProjectModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: t.textMuted,
                  fontSize: '20px',
                  cursor: 'pointer'
                }}
              >
                ×
              </button>
            </div>

            <p style={{ fontSize: '13px', color: t.textSecondary, marginBottom: '20px' }}>
              Create a project to share your initiatives with team members. They'll be able to view and edit initiatives in real-time.
            </p>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                Project Name
              </label>
              <input
                type="text"
                value={newProjectName}
                onChange={e => setNewProjectName(e.target.value)}
                placeholder="e.g., Q1 2024 Roadmap"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: t.inputBg,
                  border: `1px solid ${t.inputBorder}`,
                  borderRadius: '8px',
                  color: t.text,
                  fontSize: '14px'
                }}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter' && newProjectName.trim()) {
                    const projectId = await createProject(currentUser.uid, currentUser.email, newProjectName.trim());
                    if (projectId) {
                      const newProj = { 
                        id: projectId, 
                        name: newProjectName.trim(), 
                        ownerId: currentUser.uid,
                        ownerEmail: currentUser.email,
                        invitedEmails: []
                      };
                      setProjects([...projects, newProj]);
                      setCurrentProject(newProj);
                      setNewProjectName('');
                      setIsProjectModalOpen(false);
                      showNotification(`Project "${newProjectName.trim()}" created!`);
                    } else {
                      showNotification('Failed to create project', 'error');
                    }
                  }
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setIsProjectModalOpen(false)}
                style={{
                  padding: '10px 20px',
                  background: 'transparent',
                  border: `1px solid ${t.inputBorder}`,
                  borderRadius: '10px',
                  color: t.textSecondary,
                  fontSize: '13px',
                  fontWeight: '500'
                }}
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!newProjectName.trim()) {
                    showNotification('Please enter a project name', 'error');
                    return;
                  }
                  const projectId = await createProject(currentUser.uid, currentUser.email, newProjectName.trim());
                  if (projectId) {
                    const newProj = { 
                      id: projectId, 
                      name: newProjectName.trim(), 
                      ownerId: currentUser.uid,
                      ownerEmail: currentUser.email,
                      invitedEmails: []
                    };
                    setProjects([...projects, newProj]);
                    setCurrentProject(newProj);
                    setNewProjectName('');
                    setIsProjectModalOpen(false);
                    showNotification(`Project "${newProjectName.trim()}" created!`);
                  } else {
                    showNotification('Failed to create project', 'error');
                  }
                }}
                style={{
                  padding: '10px 24px',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: '600',
                  boxShadow: '0 4px 20px rgba(99, 102, 241, 0.4)'
                }}
              >
                Create Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Project Modal */}
      {isShareModalOpen && currentProject && (
        <div
          onClick={() => setIsShareModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: t.modalBg,
              borderRadius: '16px',
              padding: '24px',
              width: '500px',
              maxHeight: '80vh',
              overflow: 'auto',
              border: `1px solid ${t.cardBorder}`
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: t.text }}>
                  Share "{currentProject.name}"
                </h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: t.textMuted }}>
                  Invite team members to collaborate
                </p>
              </div>
              <button
                onClick={() => setIsShareModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: t.textMuted,
                  fontSize: '20px',
                  cursor: 'pointer'
                }}
              >
                ×
              </button>
            </div>

            {/* Invite by email */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                Invite by Email
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    background: t.inputBg,
                    border: `1px solid ${t.inputBorder}`,
                    borderRadius: '8px',
                    color: t.text,
                    fontSize: '14px'
                  }}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter' && inviteEmail.trim()) {
                      const email = inviteEmail.trim().toLowerCase();
                      if (!email.includes('@')) {
                        showNotification('Please enter a valid email', 'error');
                        return;
                      }
                      if (currentProject.invitedEmails?.includes(email)) {
                        showNotification('User already invited', 'error');
                        return;
                      }
                      const success = await inviteToProject(currentProject.id, email);
                      if (success) {
                        setCurrentProject({
                          ...currentProject,
                          invitedEmails: [...(currentProject.invitedEmails || []), email]
                        });
                        setInviteEmail('');
                        showNotification(`Invited ${email}!`);
                      } else {
                        showNotification('Failed to invite user', 'error');
                      }
                    }
                  }}
                />
                <button
                  onClick={async () => {
                    const email = inviteEmail.trim().toLowerCase();
                    if (!email || !email.includes('@')) {
                      showNotification('Please enter a valid email', 'error');
                      return;
                    }
                    if (currentProject.invitedEmails?.includes(email)) {
                      showNotification('User already invited', 'error');
                      return;
                    }
                    const success = await inviteToProject(currentProject.id, email);
                    if (success) {
                      setCurrentProject({
                        ...currentProject,
                        invitedEmails: [...(currentProject.invitedEmails || []), email]
                      });
                      setInviteEmail('');
                      showNotification(`Invited ${email}!`);
                    } else {
                      showNotification('Failed to invite user', 'error');
                    }
                  }}
                  style={{
                    padding: '10px 20px',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '13px',
                    fontWeight: '600'
                  }}
                >
                  Invite
                </button>
              </div>
            </div>

            {/* Current members */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '12px', fontSize: '12px', fontWeight: '600', color: t.textSecondary, textTransform: 'uppercase' }}>
                Project Members ({(currentProject.invitedEmails?.length || 0) + 1})
              </label>
              
              {/* Owner */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 16px',
                background: t.cardBg,
                border: `1px solid ${t.cardBorder}`,
                borderRadius: '10px',
                marginBottom: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontWeight: '600',
                    fontSize: '14px'
                  }}>
                    {currentProject.ownerEmail?.[0]?.toUpperCase() || 'O'}
                  </div>
                  <div>
                    <div style={{ color: t.text, fontSize: '14px', fontWeight: '500' }}>
                      {currentProject.ownerEmail}
                    </div>
                    <div style={{ color: t.textMuted, fontSize: '11px' }}>
                      Owner
                    </div>
                  </div>
                </div>
                <span style={{
                  padding: '4px 10px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  borderRadius: '20px',
                  fontSize: '11px',
                  color: '#a5b4fc'
                }}>
                  You
                </span>
              </div>

              {/* Invited members */}
              {currentProject.invitedEmails?.map(email => (
                <div
                  key={email}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px',
                    background: t.cardBg,
                    border: `1px solid ${t.cardBorder}`,
                    borderRadius: '10px',
                    marginBottom: '8px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontWeight: '600',
                      fontSize: '14px'
                    }}>
                      {email[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ color: t.text, fontSize: '14px', fontWeight: '500' }}>
                        {email}
                      </div>
                      <div style={{ color: t.textMuted, fontSize: '11px' }}>
                        Can edit
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      const success = await removeFromProject(currentProject.id, email);
                      if (success) {
                        setCurrentProject({
                          ...currentProject,
                          invitedEmails: currentProject.invitedEmails.filter(e => e !== email)
                        });
                        showNotification(`Removed ${email}`);
                      } else {
                        showNotification('Failed to remove user', 'error');
                      }
                    }}
                    style={{
                      padding: '6px 12px',
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '6px',
                      color: '#f87171',
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}

              {(!currentProject.invitedEmails || currentProject.invitedEmails.length === 0) && (
                <p style={{ textAlign: 'center', color: t.textMuted, fontSize: '13px', padding: '20px' }}>
                  No members invited yet. Invite colleagues by email above.
                </p>
              )}
            </div>

            {/* Danger zone */}
            <div style={{
              padding: '16px',
              background: 'rgba(239, 68, 68, 0.05)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: '10px'
            }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', color: '#f87171', fontWeight: '600' }}>
                Danger Zone
              </h4>
              <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: t.textMuted }}>
                Deleting this project will remove all initiatives and revoke access for all members.
              </p>
              <button
                onClick={async () => {
                  if (window.confirm(`Are you sure you want to delete "${currentProject.name}"? This cannot be undone.`)) {
                    const success = await deleteProject(currentProject.id);
                    if (success) {
                      setProjects(projects.filter(p => p.id !== currentProject.id));
                      setCurrentProject(null);
                      setIsShareModalOpen(false);
                      showNotification('Project deleted');
                    } else {
                      showNotification('Failed to delete project', 'error');
                    }
                  }
                }}
                style={{
                  padding: '8px 16px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '8px',
                  color: '#f87171',
                  fontSize: '12px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                🗑️ Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
