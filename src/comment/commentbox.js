import React, { useState, createContext, useContext } from "react";
import { Card, Button, Form } from "react-bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import axios from "axios";
import parse, { domToReact, Element, attributesToProps } from "html-react-parser";
import MarkdownIt from "markdown-it";
import styles from "./comment.module.css";

// --- Markdown rendering for comment bodies ---
// html:false keeps user-submitted comments from injecting raw HTML (XSS safe).
// linkify turns bare URLs into links; breaks preserves single newlines so the
// old `white-space: pre-wrap` behaviour is preserved for plain-text comments.
const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
});

// Render a comment's markdown source into safe React elements. Links open in a
// new tab with rel="noopener noreferrer" to avoid reverse-tabnabbing.
const renderComment = (text) => {
  if (!text) return null;
  const html = md.render(text);
  const options = {
    replace: (domNode) => {
      if (domNode instanceof Element && domNode.name === "a") {
        const props = attributesToProps(domNode.attribs);
        return (
          <a {...props} target="_blank" rel="noopener noreferrer">
            {domToReact(domNode.children, options)}
          </a>
        );
      }
    },
  };
  return parse(html, options);
};

// --- Context for triggering comment list updates ---
const CommentsContext = createContext();
export const useComments = () => useContext(CommentsContext);

export const CommentsProvider = ({ children }) => {
  const [updateTrigger, setUpdateTrigger] = useState(0);
  const triggerUpdate = () => setUpdateTrigger(Date.now());
  return (
    <CommentsContext.Provider value={{ updateTrigger, triggerUpdate }}>
      {children}
    </CommentsContext.Provider>
  );
};

// --- Comment Input Box Component ---
export function CommentInputBox({ commentuuid, blogid }) {
  const { triggerUpdate } = useComments();
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState(null);

  const handleSubmitReply = async (e) => {
    e.preventDefault();
    if (!message.trim()) return; // Prevent empty comments

    // Generate a simple client-side UUID
    const uuid = [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join("");

    try {
      await axios.post("/api/comment", {
        user: username || "anonymous",
        text: message,
        blog: blogid,
        uuid: uuid,
        parentid: commentuuid !== "-1" ? commentuuid : null,
      });

      // Clear form and trigger a refresh of the comment list
      setUsername("");
      setMessage("");
      setErrorMsg(null);
      triggerUpdate();
    } catch (error) {
      console.error("Error submitting comment:", error);
      // Surface the server's reason (or a fallback) so the user isn't left
      // guessing why the comment didn't post.
      const serverMsg = error?.response?.data?.error;
      setErrorMsg(serverMsg || "Failed to post comment. Please try again.");
    }
  };

  return (
    <div style={{ marginTop: "0" }}>
      <Card>
        <Card.Body>
          <Form onSubmit={handleSubmitReply}>
            <Form.Group className="mb-3">
              <Form.Label>Name (Optional)</Form.Label>
              <Form.Control
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Guest"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Message</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Input your message here"
                required
              />
            </Form.Group>
            <Button variant="outline-primary" type="submit">
              Comment
            </Button>
            {errorMsg && (
              <div className="text-danger small mt-2" role="alert">
                {errorMsg}
              </div>
            )}
          </Form>
        </Card.Body>
      </Card>
      <br />
      <br />
    </div>
  );
}

// --- Reply Button Component ---
function CommentReplyButton({ onReplyClick }) {
  return (
    <Button size="sm" variant="light" onClick={onReplyClick}>
      Reply
    </Button>
  );
}

// --- Comment Display Component ---
function CommentBox({ embed = 0, user, date, comment, commentuuid, blogid }) {
  const [showReply, setShowReply] = useState(false);
  const MAX_EMBED = 2;
  const ADJUST_FACTOR = 40;

  // Limit visual nesting to MAX_EMBED levels
  const adjustedEmbed = embed > MAX_EMBED ? MAX_EMBED - 1 : embed - 1;

  const cardStyle = {
    marginLeft: `${adjustedEmbed * ADJUST_FACTOR}px`,
  };

  const toggleReply = () => setShowReply(!showReply);

  return (
    <Card className="mb-3" style={cardStyle}>
      <Card.Header className="d-flex justify-content-between align-items-center flex-wrap">
        <Card.Title as="h6" className="mb-0">{user}</Card.Title>
        <Card.Subtitle as="span" className="text-muted small">
          {date}
        </Card.Subtitle>
      </Card.Header>
      <Card.Body>
        <div className={styles.comment}>{renderComment(comment)}</div>
        <CommentReplyButton onReplyClick={toggleReply} />
        {showReply && (
          <div className="mt-3">
            <CommentInputBox commentuuid={commentuuid} blogid={blogid} />
          </div>
        )}
      </Card.Body>
    </Card>
  );
}

export default CommentBox;