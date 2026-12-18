package server

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"strconv"
	"strings"

	actool "github.com/Autumn-27/norma/tool"
)

func parseTaskIDArg(raw json.RawMessage) string {
	if len(raw) == 0 {
		return ""
	}
	var s string
	if json.Unmarshal(raw, &s) == nil {
		return strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(s), "#"))
	}
	var n int64
	if json.Unmarshal(raw, &n) == nil && n > 0 {
		return strconv.FormatInt(n, 10)
	}
	return ""
}

func (s *Server) toolListProxyPool() actool.CoreTool {
	return roTool("list_proxy_pool",
		"Inspect the current global egress proxy, the proxy pool node list (with ID, name, health status and egress IP) and the custom proxy routes of every task/session container.",
		objSchema(map[string]any{}),
		func(context.Context, json.RawMessage) (actool.Result, error) {
			entries, activeID, _ := s.m.ProxyPoolSnapshot()
			rt := s.ensureRouteRuntime()
			rt.mu.RLock()
			routesCopy := make([]ContainerProxyRoute, 0, len(rt.routes))
			for _, r := range rt.routes {
				routesCopy = append(routesCopy, r)
			}
			rt.mu.RUnlock()

			globalRaw := strings.TrimSpace(s.m.GlobalProxy())
			globalDisplay := "direct"
			if globalRaw != "" {
				globalDisplay = maskSecrets(globalRaw)
			}
			routes := make([]map[string]any, 0, len(routesCopy))
			for _, r := range routesCopy {
				cp := r
				eff, _ := s.effectiveProxyDisplay(&cp)
				routes = append(routes, map[string]any{
					"scope":           r.Scope,
					"owner_id":        r.OwnerID,
					"mode":            r.Mode,
					"proxy_pool_id":   r.ProxyPoolID,
					"proxy_url":       maskSecrets(r.ProxyURL),
					"effective_proxy": eff,
					"note":            r.Note,
					"updated_at":      r.UpdatedAt,
				})
			}
			return jsonResult(map[string]any{
				"global_proxy":   globalDisplay,
				"active_pool_id": activeID,
				"entries":        entries,
				"routes":         routes,
			})
		})
}

func (s *Server) toolSetTaskProxy() actool.CoreTool {
	return wrTool("set_task_proxy",
		"Set the egress proxy or proxy pool for the sandbox container of a task (saved and applied immediately to the transparent gateway and the recording proxy).\n"+
			"- mode=pool: rotate automatically through the proxy pool (following the currently healthy active node)\n"+
			"- mode=proxy: bind a specific proxy pool node (pass proxy_pool_id, either a node ID or a name) or a custom proxy (pass proxy_url)\n"+
			"- mode=direct: force a direct connection (bypassing the global proxy/proxy pool)\n"+
			"- mode=inherit: restore inheritance of the global egress proxy setting",
		objSchema(map[string]any{
			"task_id":       strParam("Target task ID (e.g. \"5\")"),
			"mode":          map[string]any{"type": "string", "enum": []string{"inherit", "direct", "pool", "proxy"}, "description": "Proxy mode: pool=rotate through the proxy pool automatically, proxy=use a specific node or custom URL, direct=connect directly, inherit=inherit the global setting"},
			"proxy_pool_id": strParam("Optional (when mode=proxy): proxy pool node ID or name; use list_proxy_pool to inspect them"),
			"proxy_url":     strParam("Optional (when mode=proxy and no proxy_pool_id is given): custom proxy URL, e.g. socks5://host:1080 or http://user:pass@host:8080"),
			"note":          strParam("Optional: route note"),
		}, "task_id", "mode"),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			var a struct {
				TaskID      json.RawMessage `json:"task_id"`
				Mode        string          `json:"mode"`
				ProxyPoolID string          `json:"proxy_pool_id"`
				ProxyURL    string          `json:"proxy_url"`
				Note        string          `json:"note"`
			}
			if err := json.Unmarshal(in, &a); err != nil {
				return actool.Errorf("Invalid arguments: " + err.Error()), nil
			}
			taskID := parseTaskIDArg(a.TaskID)
			if taskID == "" {
				return actool.Errorf("task_id must not be empty"), nil
			}
			t, ok := s.m.Task(taskID)
			if !ok {
				return actool.Errorf(fmt.Sprintf("Task #%s does not exist", taskID)), nil
			}
			mode := strings.ToLower(strings.TrimSpace(a.Mode))
			if mode == "" {
				if strings.TrimSpace(a.ProxyPoolID) != "" || strings.TrimSpace(a.ProxyURL) != "" {
					mode = "proxy"
				} else {
					return actool.Errorf("mode must not be empty"), nil
				}
			}
			route, err := s.setContainerProxyRoute("task", t.ID, ProxyRouteInput{
				Mode:        mode,
				ProxyPoolID: a.ProxyPoolID,
				ProxyURL:    a.ProxyURL,
				Note:        a.Note,
			})
			if err != nil {
				return actool.Errorf("Failed to set the task proxy: " + err.Error()), nil
			}
			view, globalDisplay := s.containerProxyRouteView("task", t.ID)
			return jsonResult(map[string]any{
				"task_id":         t.ID,
				"task_name":       t.lifecycleSnapshot().Name,
				"scope":           route.Scope,
				"owner_id":        route.OwnerID,
				"mode":            view.Mode,
				"proxy_pool_id":   view.ProxyPoolID,
				"proxy_url":       view.ProxyURL,
				"effective_proxy": view.EffectiveProxy,
				"global_proxy":    globalDisplay,
				"note":            view.Note,
			})
		})
}

// seedProxyToolBindings adds list_proxy_pool and set_task_proxy bindings ONCE
// on existing DBs so chat agents can manage task proxies immediately.
func (s *Server) seedProxyToolBindings() {
	const flag = "proxy_tool_bindings_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	for _, agentKey := range []string{"auto", "mainagent", "pentest"} {
		if err := s.m.pg.AddAgentToToolBinding(agentKey, []string{"list_proxy_pool", "set_task_proxy"}); err != nil {
			log.Printf("[%s] failed to bind the proxy tools by default: %v", agentKey, err)
			return
		}
	}
	_ = s.m.pg.SetSetting(flag, "true")
}
