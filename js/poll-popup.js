import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

(() => {
  "use strict";

  const SUPABASE_URL = "https://bxsiniqhswmiokqshcgi.supabase.co";
  const SUPABASE_KEY = "sb_publishable_UHN349V0ftl3nJVle0za2Q_oWeHWMvd";
  const TABLE = "spydr_continuation_votes";
  const FORMSPREE_ENDPOINT = "https://formspree.io/f/xdezzqyv";
  const COMPLETED_KEY = "spydr-continuation-poll-completed-v1";
  const VOTER_KEY = "spydr-continuation-poll-voter-v1";

  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
  let channel = null;
  let isSubmitting = false;

  function getVoterId() {
    let id = localStorage.getItem(VOTER_KEY);
    if (!id) {
      id = crypto.randomUUID
        ? crypto.randomUUID()
        : `voter-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(VOTER_KEY, id);
    }
    return id;
  }

  async function getCounts() {
    const [yesResult, noResult] = await Promise.all([
      supabase.from(TABLE).select("*", { count: "exact", head: true }).eq("choice", "yes"),
      supabase.from(TABLE).select("*", { count: "exact", head: true }).eq("choice", "no")
    ]);

    if (yesResult.error) throw yesResult.error;
    if (noResult.error) throw noResult.error;
    return { yes: yesResult.count || 0, no: noResult.count || 0 };
  }

  function renderCounts(counts) {
    const total = counts.yes + counts.no;
    const yesPercent = total ? Math.round((counts.yes / total) * 100) : 0;
    const noPercent = total ? 100 - yesPercent : 0;

    document.getElementById("spydr-poll-yes-count").textContent = `${counts.yes} · ${yesPercent}%`;
    document.getElementById("spydr-poll-no-count").textContent = `${counts.no} · ${noPercent}%`;
    document.getElementById("spydr-poll-yes-bar").style.width = `${yesPercent}%`;
    document.getElementById("spydr-poll-no-bar").style.width = `${noPercent}%`;
    document.getElementById("spydr-poll-total").textContent = `${total} ${total === 1 ? "vote" : "votes"}`;
  }

  async function refreshCounts() {
    try {
      renderCounts(await getCounts());
    } catch (error) {
      console.error("Spydr poll: Could not refresh vote totals.", error);
    }
  }

  async function submitVote(choice) {
    if (isSubmitting) return;
    isSubmitting = true;

    const buttons = [...document.querySelectorAll(".spydr-poll-choice")];
    const status = document.getElementById("spydr-poll-status");
    buttons.forEach(button => button.disabled = true);
    status.textContent = "submitting your vote...";

    try {
      const voterId = getVoterId();
      const { error: voteError } = await supabase
        .from(TABLE)
        .upsert(
          { voter_id: voterId, choice },
          { onConflict: "voter_id", ignoreDuplicates: true }
        );

      if (voteError) throw voteError;

      const formData = new FormData();
      formData.append("vote", choice);
      formData.append("question", "should we continue to work on spydr or do the new site?");
      formData.append("source", "Spydr continuation poll");

      const formResponse = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" }
      });

      if (!formResponse.ok) {
        let detail = "Form submission failed.";
        try {
          const payload = await formResponse.json();
          detail = payload.errors?.map(item => item.message).join(" ") || detail;
        } catch (_) {}
        throw new Error(detail);
      }

      localStorage.setItem(COMPLETED_KEY, "true");
      document.getElementById("spydr-poll-options").hidden = true;
      document.getElementById("spydr-poll-results").hidden = false;
      status.textContent = "thank you for voting! here are the live results.";

      await refreshCounts();

      window.setTimeout(() => {
        window.location.assign("/");
      }, 2800);
    } catch (error) {
      console.error("Spydr poll: Vote submission failed.", error);
      status.textContent = "could not submit right now. please try again.";
      buttons.forEach(button => button.disabled = false);
      isSubmitting = false;
    }
  }

  function init() {
    const overlay = document.getElementById("spydr-poll-overlay");
    if (!overlay || overlay.dataset.initialized === "true") return;
    overlay.dataset.initialized = "true";

    document.querySelectorAll(".spydr-poll-choice").forEach(button => {
      button.addEventListener("click", () => submitVote(button.dataset.vote));
    });

    channel = supabase
      .channel("spydr-continuation-poll-live")
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: TABLE
      }, refreshCounts)
      .subscribe();

    // The required poll cannot be dismissed with Escape or an outside click.
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !overlay.hidden) event.preventDefault();
    });
  }

  window.SpydrPollPopup = { init };
})();
