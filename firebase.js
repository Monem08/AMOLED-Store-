// Firebase Config
const firebaseConfig = {
    apiKey: "AIzaSyADZAE40il-ftQ_APfX3Suhg9eRoUHcnRE",
    authDomain: "sfopy-hub.firebaseapp.com",
    databaseURL: "https://sfopy-hub-default-rtdb.firebaseio.com",
    projectId: "sfopy-hub",
    storageBucket: "sfopy-hub.firebasestorage.app",
    messagingSenderId: "575689728624",
    appId: "1:575689728624:web:3273bcda06df2216f60ab5",
    measurementId: "G-HVQPDS3FKH"
};

firebase.initializeApp(firebaseConfig);
window.db = firebase.database();
window.auth = firebase.auth();
window.googleProvider = new firebase.auth.GoogleAuthProvider();
