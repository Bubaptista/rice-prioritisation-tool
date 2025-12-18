// Firestore Database Service
import { 
  doc, 
  setDoc, 
  getDoc, 
  onSnapshot,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  deleteDoc,
  updateDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from './firebase';

// ============ INITIATIVES ============

// Save initiatives for a user
export async function saveInitiatives(userId, initiatives) {
  try {
    await setDoc(doc(db, 'users', userId), {
      initiatives: initiatives,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return true;
  } catch (error) {
    console.error('Error saving initiatives:', error);
    return false;
  }
}

// Load initiatives for a user
export async function loadInitiatives(userId) {
  try {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return docSnap.data().initiatives || [];
    }
    return null; // No data yet
  } catch (error) {
    console.error('Error loading initiatives:', error);
    return null;
  }
}

// Subscribe to real-time updates
export function subscribeToInitiatives(userId, callback) {
  const docRef = doc(db, 'users', userId);
  
  return onSnapshot(docRef, (doc) => {
    if (doc.exists()) {
      callback(doc.data().initiatives || []);
    }
  }, (error) => {
    console.error('Error subscribing to initiatives:', error);
  });
}

// ============ PROJECTS (Sharing) ============

// Create a new project
export async function createProject(ownerId, ownerEmail, projectName) {
  try {
    const projectRef = await addDoc(collection(db, 'projects'), {
      name: projectName,
      ownerId: ownerId,
      ownerEmail: ownerEmail,
      members: [{ email: ownerEmail, odI: ownerId, role: 'owner' }],
      invitedEmails: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return projectRef.id;
  } catch (error) {
    console.error('Error creating project:', error);
    return null;
  }
}

// Get projects owned by user
export async function getOwnedProjects(userId) {
  try {
    const q = query(collection(db, 'projects'), where('ownerId', '==', userId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting owned projects:', error);
    return [];
  }
}

// Get projects where user is a member (shared with them)
export async function getSharedProjects(userEmail) {
  try {
    const q = query(collection(db, 'projects'), where('invitedEmails', 'array-contains', userEmail));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting shared projects:', error);
    return [];
  }
}

// Invite user to project
export async function inviteToProject(projectId, email) {
  try {
    const projectRef = doc(db, 'projects', projectId);
    await updateDoc(projectRef, {
      invitedEmails: arrayUnion(email),
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error('Error inviting to project:', error);
    return false;
  }
}

// Remove user from project
export async function removeFromProject(projectId, email) {
  try {
    const projectRef = doc(db, 'projects', projectId);
    await updateDoc(projectRef, {
      invitedEmails: arrayRemove(email),
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error('Error removing from project:', error);
    return false;
  }
}

// Delete project
export async function deleteProject(projectId) {
  try {
    await deleteDoc(doc(db, 'projects', projectId));
    return true;
  } catch (error) {
    console.error('Error deleting project:', error);
    return false;
  }
}

// Save project initiatives
export async function saveProjectInitiatives(projectId, initiatives) {
  try {
    const projectRef = doc(db, 'projects', projectId);
    await updateDoc(projectRef, {
      initiatives: initiatives,
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error('Error saving project initiatives:', error);
    return false;
  }
}

// Load project data
export async function loadProject(projectId) {
  try {
    const docRef = doc(db, 'projects', projectId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error loading project:', error);
    return null;
  }
}

// Subscribe to project updates (real-time)
export function subscribeToProject(projectId, callback) {
  const docRef = doc(db, 'projects', projectId);
  
  return onSnapshot(docRef, (doc) => {
    if (doc.exists()) {
      callback({ id: doc.id, ...doc.data() });
    }
  }, (error) => {
    console.error('Error subscribing to project:', error);
  });
}

// ============ TEAMS ============

// Save teams for a user
export async function saveTeams(userId, teams) {
  try {
    await setDoc(doc(db, 'users', userId), {
      teams: teams,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return true;
  } catch (error) {
    console.error('Error saving teams:', error);
    return false;
  }
}

// Load teams for a user
export async function loadTeams(userId) {
  try {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return docSnap.data().teams || null;
    }
    return null;
  } catch (error) {
    console.error('Error loading teams:', error);
    return null;
  }
}
