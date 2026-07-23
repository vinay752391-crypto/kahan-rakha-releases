import React, { useState, useEffect } from "react";
import { LocalNotifications } from "@capacitor/local-notifications";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import { FirebaseFirestore } from "@capacitor-firebase/firestore";

import ReactDOM from "react-dom/client";
import "./style.css";

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    FirebaseAuthentication.addListener("authStateChange", (change) => {
      setUser(change.user || null);
      console.log("AUTH USER:", JSON.stringify(change.user));
      setAuthLoading(false);
    });

    FirebaseAuthentication.getCurrentUser().then((result) => {
      setUser(result.user || null);
      console.log("CURRENT USER:", JSON.stringify(result.user));
      setAuthLoading(false);
    }).catch(() => {
      setAuthLoading(false);
    });
  }, []);

  const loginWithGoogle = async () => {
    try {
      const result = await FirebaseAuthentication.signInWithGoogle();
      const loggedUser = result?.user;

      if (loggedUser?.uid) {
        alert("Google Login Success!\n\nUser UID:\n" + loggedUser.uid);
      } else {
        alert("Google Login hua, lekin User UID nahi mili.");
      }
    } catch (error) {
      console.error("Google Login Error:", error);
      const code = error?.code || "unknown";
      const message = error?.message || String(error);
      alert("Google Login Error\\n\\nCode: " + code + "\\n\\n" + message);
    }
  };

  const logout = async () => {
    try {
      await FirebaseAuthentication.signOut();
      setUser(null);
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };
  const [theme, setTheme] = useState(() => localStorage.getItem("kahanRakhaTheme") || "light");

  useEffect(() => {
    if (theme === "dark") {
      document.body.classList.add("darkMode");
    } else if (theme === "system") {
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        document.body.classList.add("darkMode");
      } else {
        document.body.classList.remove("darkMode");
      }
    } else {
      document.body.classList.remove("darkMode");
    }
  }, [theme]);

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem("kahanRakhaTheme", newTheme);
  };

  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem("kahanRakhaItems");
    return saved ? JSON.parse(saved) : [];
  });

  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [place, setPlace] = useState("");
  const [photo, setPhoto] = useState("");
  const [editId, setEditId] = useState(null);
  const [page, setPage] = useState("home");

  const requestNotificationPermission = async () => {
    const permission = await LocalNotifications.requestPermissions();
    return permission.display === "granted";
  };

  const saveItems = async (newItems) => {
    setItems(newItems);

    localStorage.setItem(
      "kahanRakhaItems",
      JSON.stringify(newItems)
    );

    if (!user?.uid) {
      alert("Local save ho gaya, lekin Google User UID nahi mili.");
      console.log("NO USER UID:", user);
      return false;
    }

    try {
      console.log("SAVING TO FIRESTORE. UID:", user.uid);

      await FirebaseFirestore.setDocument({
        reference: `users/${user.uid}`,
        data: {
          uid: user.uid,
          items: newItems,
          updatedAt: new Date().toISOString(),
        },
        merge: true,
      });

      console.log("FIRESTORE SAVE SUCCESS");
      alert("Item Cloud me save ho gaya!");
      return true;
    } catch (error) {
      console.error("FIRESTORE SAVE ERROR:", error);

      const errorMessage =
        error?.message || JSON.stringify(error) || String(error);

      alert("Firestore Error:\n\n" + errorMessage);

      return false;
    }
  };

  // Load items from Firestore when Google user logs in
  useEffect(() => {
    const loadItemsFromFirestore = async () => {
      if (!user?.uid) return;

      try {
        const result = await FirebaseFirestore.getDocument({
          reference: `users/${user.uid}`,
        });

        console.log("Firestore document result:", result);

        // Capacitor Firebase Firestore may return document data
        // in different response shapes depending on plugin version.
        const cloudData =
          result?.snapshot?.data ||
          result?.data ||
          result?.snapshot ||
          null;

        console.log("Firestore cloud data:", cloudData);

        if (cloudData && Array.isArray(cloudData.items)) {
          setItems(cloudData.items);

          localStorage.setItem(
            "kahanRakhaItems",
            JSON.stringify(cloudData.items)
          );

          console.log("Items loaded from Firestore successfully");
        } else {
          console.log("No cloud items found. Keeping local items.");
        }
      } catch (error) {
        console.error("Firestore load error:", error);
        console.log("Using local items as backup.");
      }
    };

    loadItemsFromFirestore();
  }, [user?.uid]);

  const handlePhoto = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      setPhoto(reader.result);
    };

    reader.readAsDataURL(file);
  };

  const addOrUpdateItem = async () => {
    if (!name.trim() || !place.trim()) {
      alert("Please enter both the item name and location.");
      return;
    }

    if (editId !== null) {
      const updatedItems = items.map((item) =>
        item.id === editId
          ? {
              ...item,
              name: name.trim(),
              place: place.trim(),
              photo: photo,
            }
          : item
      );

      await saveItems(updatedItems);
      setEditId(null);
    } else {
      const newItem = {
        id: Date.now(),
        name: name.trim(),
        place: place.trim(),
        photo: photo,
      };

      await saveItems([...items, newItem]);
      requestNotificationPermission().then((granted) => {
        if (granted) {
          LocalNotifications.schedule({
            notifications: [{
              id: Math.floor(Date.now() / 1000),
              title: "Kahan Rakha?",
              body: `${newItem.name} is saved at ${newItem.place}.`,
              schedule: { at: new Date(Date.now() + 1000) }
            }]
          });
        }
      });
        }

    // Reset form after item is successfully added/updated
    setTimeout(() => {
      setName("");
      setPlace("");
      setPhoto("");
      setEditId(null);
    }, 100);
  };

  const editItem = (item) => {
    setName(item.name);
    setPlace(item.place);
    setPhoto(item.photo || "");
    setEditId(item.id);
    setPage("home");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const deleteItem = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this item?"
    );

    if (confirmDelete) {
      await saveItems(items.filter((item) => item.id !== id));
    }
  };

  const cancelEdit = () => {
    setEditId(null);
    setName("");
    setPlace("");
    setPhoto("");
  };

  const filteredItems = items.filter((item) =>
    `${item.name} ${item.place}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openMyItems = () => {
    setSearch("");
    setPage("myItems");
  };

  const openSearch = () => {
    setPage("search");
  };

  if (authLoading) {
    return (
      <div className="app">
        <main className="loginPage">
          <div className="loginCard">
            <div className="brandIcon">📍</div>
            <h1>Kahan Rakha?</h1>
            <p>Loading...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app">
        <main className="loginPage">
          <div className="loginCard">
            <div className="brandIcon">📍</div>
            <h1>Kahan Rakha?</h1>
            <p>अपनी चीज़ें सुरक्षित रखने के लिए Google से Login करें</p>

            <button
              className="googleLoginButton"
              onClick={loginWithGoogle}
            >
              🔐 Continue with Google
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app">

      {page === "home" && (
        <main>

          <header className="header">

            <div className="brandIcon">
              📍
            </div>

            <div className="brandText">
              <h1>Kahan Rakha?</h1>
              <p>Find your things easily</p>
            </div>

            <button className="bellButton">
              🔔
            </button>

          </header>

          <div className="searchBox">
            <span>🔍</span>

            <input
              type="text"
              placeholder="What are you looking for?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <section className="welcomeCard">

            <div>
              <h2>
                Remember Where You Keep Things 📦
              </h2>

              <p>
                Save the location of anything and
                easily find it whenever you need it.
              </p>
            </div>

            <div className="welcomeEmoji">
              🏠
            </div>

          </section>

          <section className="quickActions">

            <button
              className="actionCard"
              onClick={() =>
                document
                  .getElementById("itemName")
                  .focus()
              }
            >

              <span className="actionIcon purple">
                ➕
              </span>

              <strong>Add Item</strong>

              <small>
                Save a new item
              </small>

            </button>

            <label className="actionCard">

              <span className="actionIcon blue">
                📷
              </span>

              <strong>Add Photo</strong>

              <small>
                Choose an item photo
              </small>

              <input
                type="file"
                accept="image/*"
                onChange={handlePhoto}
                hidden
              />

            </label>

          </section>

          <section className="addForm">

            <h2>
              {editId !== null
                ? "✏️ Edit Item"
                : "➕ Add New Item"}
            </h2>

            <input
              id="itemName"
              type="text"
              placeholder="📦 Item Name"
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
            />

            <input
              type="text"
              placeholder="📍 Where is it kept?"
              value={place}
              onChange={(e) =>
                setPlace(e.target.value)
              }
            />

            {photo && (
              <div className="photoPreviewBox">

                <img
                  src={photo}
                  alt="Preview"
                  className="preview"
                />

                <button
                  onClick={() => setPhoto("")}
                >
                  ✕ Remove Photo
                </button>

              </div>
            )}

            <button
              className="saveButton"
              onClick={addOrUpdateItem}
            >
              {editId !== null
                ? "💾 Save Changes"
                : "＋ Save Item"}
            </button>

            {editId !== null && (
              <button
                className="cancelButton"
                onClick={cancelEdit}
              >
                Cancel
              </button>
            )}

          </section>

          <div className="sectionHeader">

            <h2>
              My Items ({filteredItems.length})
            </h2>

            <button>
              Recent
            </button>

          </div>

          <section className="itemsList">

            {filteredItems.length === 0 ? (

              <div className="emptyState">

                <div>📦</div>

                <h3>
                  No items saved yet
                </h3>

                <p>
                  Add your first item above
                </p>

              </div>

            ) : (

              filteredItems.map((item) => (

                <div
                  className="itemCard"
                  key={item.id}
                >

                  {item.photo ? (

                    <img
                      src={item.photo}
                      alt={item.name}
                      className="itemPhoto"
                    />

                  ) : (

                    <div className="itemIcon">
                      📦
                    </div>

                  )}

                  <div className="itemDetails">

                    <h3>
                      {item.name}
                    </h3>

                    <p>
                      📍 {item.place}
                    </p>

                  </div>

                  <div className="itemButtons">

                    <button
                      onClick={() =>
                        editItem(item)
                      }
                    >
                      ✏️
                    </button>

                    <button
                      onClick={() =>
                        deleteItem(item.id)
                      }
                    >
                      🗑️
                    </button>

                  </div>

                </div>

              ))

            )}

          </section>

        </main>
      )}

      {page === "myItems" && (
        <main className="myItemsPage">
          <header className="pageHeader">
            <button
              className="backButton"
              onClick={() => setPage("home")}
            >
              ←
            </button>
            <div>
              <h1>My Items</h1>
              <p>All your saved items</p>
            </div>
          </header>

          <div className="searchBox">
            <span>🔍</span>
            <input
              id="myItemsSearch"
              type="text"
              placeholder="Search items or locations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch("")}>
                ✕
              </button>
            )}
          </div>

          <div className="sectionHeader">
            <h2>Saved Items ({filteredItems.length})</h2>
          </div>

          <section className="itemsList">
            {filteredItems.length === 0 ? (
              <div className="emptyState">
                <div>📦</div>
                <h3>
                  {search ? "No matching items found" : "No items saved yet"}
                </h3>
                <p>
                  {search
                    ? "Try another item name or location."
                    : "Your saved items will appear here."}
                </p>
              </div>
            ) : (
              filteredItems.map((item) => (
                <div className="itemCard" key={item.id}>
                  {item.photo ? (
                    <img
                      src={item.photo}
                      alt={item.name}
                      className="itemPhoto"
                    />
                  ) : (
                    <div className="itemIcon">📦</div>
                  )}

                  <div className="itemDetails">
                    <h3>{item.name}</h3>
                    <p>📍 {item.place}</p>
                  </div>

                  <div className="itemButtons">
                    <button onClick={() => editItem(item)}>✏️</button>
                    <button onClick={() => deleteItem(item.id)}>🗑️</button>
                  </div>
                </div>
              ))
            )}
          </section>
        </main>
      )}

      {page === "search" && (
        <main className="searchPage">
          <header className="pageHeader">
            <button
              className="backButton"
              onClick={() => setPage("home")}
            >
              ←
            </button>
            <div>
              <h1>Search</h1>
              <p>Find your saved items quickly</p>
            </div>
          </header>

          <div className="searchBox">
            <span>🔍</span>
            <input
              id="globalSearch"
              type="text"
              placeholder="Search item name or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
            {search && (
              <button onClick={() => setSearch("")}>
                ✕
              </button>
            )}
          </div>

          {search.trim() === "" ? (
            <div className="emptyState">
              <div>🔍</div>
              <h3>Search your items</h3>
              <p>Type an item name or location above.</p>
            </div>
          ) : (
            <section className="itemsList">
              {filteredItems.length === 0 ? (
                <div className="emptyState">
                  <div>📦</div>
                  <h3>No matching items found</h3>
                  <p>Try another item name or location.</p>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div className="itemCard" key={item.id}>
                    {item.photo ? (
                      <img
                        src={item.photo}
                        alt={item.name}
                        className="itemPhoto"
                      />
                    ) : (
                      <div className="itemIcon">📦</div>
                    )}

                    <div className="itemDetails">
                      <h3>{item.name}</h3>
                      <p>📍 {item.place}</p>
                    </div>

                    <div className="itemButtons">
                      <button onClick={() => editItem(item)}>✏️</button>
                      <button onClick={() => deleteItem(item.id)}>🗑️</button>
                    </div>
                  </div>
                ))
              )}
            </section>
          )}
        </main>
      )}

      {page === "settings" && (
        <main className="settingsPage">

          <header className="settingsTitle">
            <div>
              <h1>Settings</h1>
              <p>Manage your account and preferences</p>
            </div>

            <div className="settingsIcon">
              ⚙️
            </div>
          </header>

          {/* Backup & Sync */}
          <section className="syncCard">

            <div className="syncTop">
              <div className="syncIcon">
                ☁️
              </div>

              <div className="syncText">
                <h2>Backup & Sync</h2>

                <div className="syncStatus">
                  <span>Synced with Google</span>
                  <b>✓</b>
                </div>

                <p>
                  Your items are safely backed up in the cloud.
                </p>
              </div>

              <div className="syncActive">
                ☁️ Active
              </div>
            </div>

            <div className="syncDivider"></div>

            {/* Google Account */}
            <div
              className="syncRow"
              onClick={async () => {
                try {
                  const result =
                    await FirebaseAuthentication.signInWithGoogle();

                  if (result?.user) {
                    setUser(result.user);

                    alert(
                      "Google Account selected!\n\n" +
                      (result.user.email || "Google User")
                    );
                  }
                } catch (error) {
                  console.error("Account Switch Error:", error);

                  alert(
                    "Google Account change nahi ho paya.\n\n" +
                    (error?.message || String(error))
                  );
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <div className="syncRowIcon">
                👤
              </div>

              <div className="syncRowInfo">
                <strong>Google Account</strong>
                <span>
                  {user?.email || "Google User"}
                </span>
              </div>

              <span className="rowArrow">›</span>
            </div>

            {/* Last Synced */}
            <div className="syncRow">
              <div className="syncRowIcon">
                🗓️
              </div>

              <div className="syncRowInfo">
                <strong>Last Synced</strong>
                <span>
                  Cloud backup is active
                </span>
              </div>

              <button
                className="syncNowButton"
                onClick={async () => {
                  if (user?.uid) {
                    const success = await saveItems(items);

                    if (success) {
                      alert("Backup synced successfully!");
                    }
                  } else {
                    alert("Please login with Google first.");
                  }
                }}
              >
                Sync Now
              </button>
            </div>

          </section>

          {/* Settings Options */}
          <section className="settingsCard">

            {/* Security */}
            <button
              className="settingRow"
              onClick={() => setPage("privacy")}
            >
              <span className="settingEmoji">
                🔒
              </span>

              <div>
                <strong>Security</strong>
                <small>Manage app security</small>
              </div>

              <b>›</b>
            </button>

            {/* Appearance */}
            <button
              className="settingRow"
              onClick={() => setPage("theme")}
            >
              <span className="settingEmoji">
                🎨
              </span>

              <div>
                <strong>Appearance</strong>
                <small>Choose your app theme</small>
              </div>

              <b>›</b>
            </button>

            {/* Notifications */}
            <button
              className="settingRow"
              onClick={() => requestNotificationPermission()}
            >
              <span className="settingEmoji">
                🔔
              </span>

              <div>
                <strong>Notifications</strong>
                <small>Manage notification settings</small>
              </div>

              <b>›</b>
            </button>

            {/* About App */}
            <button
              className="settingRow"
              onClick={() => setPage("about")}
            >
              <span className="settingEmoji">
                ℹ️
              </span>

              <div>
                <strong>About App</strong>
                <small>App information and support</small>
              </div>

              <b>›</b>
            </button>

          </section>

          {/* Logged in Account */}
          <section className="accountCard">

            <div className="accountIcon">
              👤
            </div>

            <div className="accountInfo">
              <small>Logged in as</small>

              <strong>
                {user?.displayName || "Google User"}
              </strong>

              <span>
                {user?.email || ""}
              </span>
            </div>

          </section>

          {/* Logout */}
          <button
            className="logoutButton"
            onClick={logout}
          >
            <span className="logoutIcon">
              🚪
            </span>

            <div>
              <strong>Logout</strong>
              <small>Sign out from your account</small>
            </div>

            <span className="logoutArrow">
              ›
            </span>
          </button>

          {/* Founder */}
          <div className="founderCard">

            <div className="founderIcon">
              👤
            </div>

            <div>
              <small>Founder</small>
              <strong>Vinay Sharma</strong>
            </div>

            <span>
              💜
            </span>

          </div>

        </main>
      )}

      {page === "theme" && (
        <main className="themePage">
          <header className="aboutHeader">
            <button
              className="backButton"
              onClick={() => setPage("settings")}
            >
              ←
            </button>
            <div>
              <h1>Theme</h1>
              <p>Choose your preferred app appearance</p>
            </div>
          </header>

          <section className="themeCard">
            <button className="themeOption" onClick={() => changeTheme("light")}>
              <span className="themeEmoji">☀️</span>
              <div>
                <strong>Light</strong>
                <small>Use light theme</small>
              </div>
            </button>

            <button className="themeOption" onClick={() => changeTheme("dark")}>
              <span className="themeEmoji">🌙</span>
              <div>
                <strong>Dark</strong>
                <small>Use dark theme</small>
              </div>
            </button>

            <button className="themeOption" onClick={() => changeTheme("system")}>
              <span className="themeEmoji">📱</span>
              <div>
                <strong>System Default</strong>
                <small>Follow your device theme</small>
              </div>
            </button>
          </section>
        </main>
      )}

      {page === "privacy" && (
        <main className="aboutPage">
          <header className="aboutHeader">
            <button className="backButton" onClick={() => setPage("settings")}>←</button>
            <div>
              <h1>Privacy</h1>
              <p>Your privacy matters</p>
            </div>
          </header>

          <section className="aboutCard">
            <h2>🔒 Your Privacy</h2>
            <p>
              Kahan Rakha? stores your saved items and locations locally on your device.
              Your personal data is not sent to our servers.
            </p>

            <h3>📱 Local Storage</h3>
            <p>
              Your saved items are stored locally in the app on your device.
            </p>

            <h3>📷 Photos</h3>
            <p>
              Photos you add are stored locally with your saved items.
            </p>

            <h3>🔔 Notifications</h3>
            <p>
              Notifications are used only to remind you about your saved items.
            </p>
          </section>
        </main>
      )}

      {page === "about" && (
        <main className="aboutPage">
          <header className="aboutHeader">
            <button className="backButton" onClick={() => setPage("settings")}>←</button>
            <div>
              <h1>About Kahan Rakha?</h1>
              <p>Simple. Smart. Organized.</p>
            </div>
          </header>

          <section className="aboutHero">
            <div className="aboutLogo">📍</div>
            <h2>Kahan Rakha?</h2>
            <p>Your simple and smart everyday item organizer.</p>
            <span className="versionBadge">Version 1.0.0</span>
          </section>

          <section className="aboutCard">
            <h2>Never forget where you kept it.</h2>
            <p>Save the item name, location, and photo, then find your things quickly whenever you need them.</p>
          </section>

          <section className="aboutCard">
            <h2>✨ Key Features</h2>
            <div className="featureItem"><span>📦</span><div><strong>Save Items</strong><p>Keep a record of your everyday belongings.</p></div></div>
            <div className="featureItem"><span>📍</span><div><strong>Save Locations</strong><p>Remember exactly where you kept something.</p></div></div>
            <div className="featureItem"><span>📷</span><div><strong>Add Photos</strong><p>Add photos to recognize your items easily.</p></div></div>
            <div className="featureItem"><span>🔍</span><div><strong>Smart Search</strong><p>Quickly find saved items by name or location.</p></div></div>
            <div className="featureItem"><span>✏️</span><div><strong>Edit & Delete</strong><p>Easily update or remove saved items.</p></div></div>
            <div className="featureItem"><span>🔒</span><div><strong>Private & Simple</strong><p>Your saved information stays on your device.</p></div></div>
          </section>

          <section className="aboutQuote">
            <p>So you always remember where you kept it.</p>
          </section>

          <div className="founderCard aboutFounder">
            <div className="founderIcon">👤</div>
            <div><small>Founder</small><strong>Vinay Sharma</strong></div>
            <span>💜</span>
          </div>

          <p className="madeWithLove">Made with ❤️ for a simpler everyday life.</p>
        </main>
      )}



      <nav className="bottomNav">

        <button
          className={
            page === "home"
              ? "active"
              : ""
          }
          onClick={() =>
            setPage("home")
          }
        >
          <span>🏠</span>
          <small>Home</small>
        </button>

        <button
          className={
            page === "myItems"
              ? "active"
              : ""
          }
          onClick={openMyItems}
        >
          <span>📦</span>
          <small>My Items</small>
        </button>

        <button
          className={
            page === "search"
              ? "active"
              : ""
          }
          onClick={openSearch}
        >
          <span>🔍</span>
          <small>Search</small>
        </button>

        <button
          className={
            page === "settings"
              ? "active"
              : ""
          }
          onClick={() =>
            setPage("settings")
          }
        >
          <span>⚙️</span>
          <small>Settings</small>
        </button>

      </nav>

    </div>
  );
}

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
