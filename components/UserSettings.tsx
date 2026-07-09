/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { CSSProperties, useEffect, useState } from 'react';
import Modal from './Modal';
import { useAPI, useUI, useUser } from '@/lib/state';

const requiredLabelStyle: CSSProperties = { color: 'var(--accent-red)' };
const showKeyLabelStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 12,
  opacity: 0.85,
  marginTop: 6,
  cursor: 'pointer',
};
const hintStyle: CSSProperties = { fontSize: 12, opacity: 0.8, marginTop: 6 };
const savedStyle: CSSProperties = { fontSize: 12, color: '#34a853', marginTop: 4 };

export default function UserSettings() {
  const { name, info, setName, setInfo } = useUser();
  const { setShowUserConfig } = useUI();
  const { apiKey, setApiKey } = useAPI();

  // Local editable copy of the key so typing does not recreate the live client on every keystroke.
  const [keyInput, setKeyInput] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    setKeyInput(apiKey);
  }, [apiKey]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Save (cache) the key once; it auto-loads on future reloads.
    setApiKey(keyInput);
    setShowUserConfig(false);
  }

  return (
    <Modal onClose={() => setShowUserConfig(false)}>
      <div className="userSettings">
        <p>
          This is a simple tool that allows you to design, test, and banter with
          custom AI characters on the fly.
        </p>

        <form onSubmit={handleSubmit}>
          <div>
            <p>
              Gemini API Key <span style={requiredLabelStyle}>(required)</span>
            </p>
            <input
              type={showKey ? 'text' : 'password'}
              name="apiKey"
              value={keyInput}
              onChange={e => setKeyInput(e.target.value)}
              placeholder="Dán API key vào đây (AIza...)"
              autoComplete="off"
              spellCheck={false}
            />
            <label style={showKeyLabelStyle}>
              <input
                type="checkbox"
                checked={showKey}
                onChange={e => setShowKey(e.target.checked)}
              />
              Hiện API key
            </label>
            <p style={hintStyle}>
              Key chỉ cần nhập 1 lần — được lưu vào bộ nhớ trình duyệt (cache) và tự
              động tải lại chính xác ở những lần sau. Lấy key miễn phí tại{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
              >
                aistudio.google.com/apikey
              </a>
              .
            </p>
            {apiKey ? <p style={savedStyle}>✓ Đã lưu API key</p> : null}
          </div>

          <p>Adding this optional info makes the experience more fun:</p>

          <div>
            <p>Your name</p>
            <input
              type="text"
              name="name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="What do you like to be called?"
            />
          </div>

          <div>
            <p>Your info</p>
            <textarea
              rows={3}
              name="info"
              value={info}
              onChange={e => setInfo(e.target.value)}
              placeholder="Things we should know about you… Likes, dislikes, hobbies, interests, favorite movies, books, tv shows, foods, etc."
            />
          </div>

          <button className="button primary">Let’s go!</button>
        </form>
      </div>
    </Modal>
  );
}
