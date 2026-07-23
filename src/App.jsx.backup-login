import { useState } from 'react'

function App() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState('home')

  const items = [
    {
      name: 'Remote (AC)',
      location: 'टेबल के दाईं साइड',
      icon: '📺',
    },
    {
      name: 'Wallet',
      location: 'बैग के अंदर वाली जेब',
      icon: '👛',
    },
  ]

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="app">

      {page === 'home' && (
        <main className="homePage">

          <header className="header">
            <div className="brandIcon">📍</div>

            <div className="brandText">
              <h1>Kahan Rakha?</h1>
              <p>Find your belongings easily</p>
            </div>

            <button className="bellButton">🔔</button>
          </header>

          <div className="searchBox">
            <span>🔍</span>

            <input
              type="text"
              placeholder="कौन सी चीज़ खोज रहे हैं?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <section className="welcomeCard">
            <div>
              <h2>Remember where you keep your things 📦</h2>
              <p>
                किसी भी सामान की जगह सेव करें और जरूरत पड़ने पर
                Find them quickly and easily.
              </p>
            </div>

            <div className="welcomeEmoji">🏠</div>
          </section>

          <section className="quickActions">

            <button className="actionCard">
              <span className="actionIcon purple">➕</span>
              <strong>चीज़ जोड़ें</strong>
              <small>नई चीज़ सेव करें</small>
            </button>

            <button className="actionCard">
              <span className="actionIcon blue">📷</span>
              <strong>Photo जोड़ें</strong>
              <small>सामान की फोटो सेव करें</small>
            </button>

          </section>

          <div className="sectionHeader">
            <h2>हाल की चीज़ें</h2>
            <button>सभी देखें</button>
          </div>

          <section className="itemsList">

            {filteredItems.length > 0 ? (
              filteredItems.map((item, index) => (
                <div className="itemCard" key={index}>

                  <div className="itemIcon">
                    {item.icon}
                  </div>

                  <div className="itemDetails">
                    <h3>{item.name}</h3>
                    <p>📍 {item.location}</p>
                    <small>अभी सेव किया गया</small>
                  </div>

                  <button className="moreButton">
                    ⋮
                  </button>

                </div>
              ))
            ) : (
              <div className="emptyState">
                <div>📦</div>
                <h3>कोई सामान नहीं मिला</h3>
                <p>कुछ और खोजकर देखें</p>
              </div>
            )}

          </section>

          <button className="floatingButton">
            ＋
          </button>

        </main>
      )}

      {page === 'settings' && (
        <main className="settingsPage">

          <header className="settingsTitle">
            <div className="settingsIcon">⚙️</div>

            <div>
              <h1>Settings</h1>
              <p>Manage your app settings</p>
            </div>
          </header>

          <section className="settingsCard">

            <button className="settingRow">
              <span className="settingEmoji">🎨</span>

              <div>
                <strong>थीम</strong>
                <small>ऐप का थीम बदलें</small>
              </div>

              <b>›</b>
            </button>

            <button className="settingRow">
              <span className="settingEmoji">🔔</span>

              <div>
                <strong>नोटिफिकेशन</strong>
                <small>नोटिफ
