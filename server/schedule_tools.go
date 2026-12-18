package server

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"strconv"
	"strings"
	"time"
	actool "github.com/Autumn-27/norma/tool"
)

func parseInt64Flexible(raw json.RawMessage) (int64, bool) {
	if len(raw) == 0 {
		return 0, false
	}
	var n int64
	if json.Unmarshal(raw, &n) == nil && n > 0 {
		return n, true
	}
	var s string
	if json.Unmarshal(raw, &s) == nil {
		s = strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(s), "#"))
		if v, err := strconv.ParseInt(s, 10, 64); err == nil && v > 0 {
			return v, true
		}
	}
	return 0, false
}

func parseInt64SliceFlexible(raws []json.RawMessage) ([]int64, error) {
	out := make([]int64, 0, len(raws))
	seen := map[int64]bool{}
	for _, r := range raws {
		id, ok := parseInt64Flexible(r)
		if !ok {
			return nil, fmt.Errorf("Invalid task ID: %s", string(r))
		}
		if !seen[id] {
			seen[id] = true
			out = append(out, id)
		}
	}
	return out, nil
}

func serverClockMeta(now time.Time) (string, string, int) {
	_, offsetSec := now.Zone()
	return now.Format(time.RFC3339), time.Local.String(), offsetSec / 60
}

func (s *Server) toolListTaskSchedules() actool.CoreTool {
	return roTool("list_task_schedules",
		"List every scheduled calendar task (including the current server time and timezone, the rule type, the start/end times, the linked tasks, the proxy configuration, the status and the next trigger time).",
		objSchema(map[string]any{}),
		func(context.Context, json.RawMessage) (actool.Result, error) {
			if s.m.pg == nil {
				return actool.Errorf("The database is not initialized"), nil
			}
			items, err := s.m.pg.ListTaskSchedules()
			if err != nil {
				return actool.Errorf("Failed to query the scheduled tasks: " + err.Error()), nil
			}
			dtos := make([]map[string]any, 0, len(items))
			for _, item := range items {
				dtos = append(dtos, s.scheduleDTO(item))
			}
			srvTime, srvTZ, srvOffset := serverClockMeta(time.Now())
			return jsonResult(map[string]any{
				"server_time":               srvTime,
				"server_timezone":           srvTZ,
				"server_utc_offset_minutes": srvOffset,
				"schedules":                 dtos,
			})
		})
}

func (s *Server) toolCreateTaskSchedule() actool.CoreTool {
	return wrTool("create_task_schedule",
		"Create a scheduled calendar task that automatically starts and pauses one or more tasks inside a given calendar window (optionally binding an egress proxy/proxy pool).\n"+
			"- schedule_type=weekly: repeats every week, weekdays takes 1-7 (1=Monday...7=Sunday), start_time is required (HH:MM), end_time is optional (leave it empty to keep running after the start; a value earlier than start_time means it runs across midnight into the next day).\n"+
			"- schedule_type=once: a single run or a multi-day range, run_date is required (YYYY-MM-DD), end_date is optional (YYYY-MM-DD), start_time is required and end_time is optional.\n"+
			"- Before creating one you can call list_task_schedules to see the current server_time, or list_tasks to see the task IDs.",
		objSchema(map[string]any{
			"name":              strParam("Schedule name (required)"),
			"schedule_type":     map[string]any{"type": "string", "enum": []string{"once", "weekly"}, "description": "Rule type: once=single run, weekly=repeats every week"},
			"start_time":        strParam("Start time, format HH:MM (e.g. 18:00)"),
			"end_time":          strParam("End time, format HH:MM (optional; empty = keep running, earlier than start_time = ends on the next day)"),
			"run_date":          strParam("Start date YYYY-MM-DD (required when schedule_type=once)"),
			"end_date":          strParam("End date YYYY-MM-DD (optional, only used when schedule_type=once spans several days)"),
			"weekdays":          map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": "Weekday list 1-7 for a weekly rule (1=Monday...7=Sunday; required when schedule_type=weekly)"},
			"timezone_mode":     map[string]any{"type": "string", "enum": []string{"beijing", "system"}, "description": "Timezone mode: beijing=Beijing time (default), system=the current server timezone"},
			"enabled":           map[string]any{"type": "boolean", "description": "Whether the schedule is enabled, defaults to true"},
			"start_immediately": map[string]any{"type": "boolean", "description": "Whether to run the linked tasks right after saving, defaults to false"},
			"task_ids":          map[string]any{"type": "array", "items": map[string]any{"type": "string"}, "description": "List of linked task IDs (numbers or strings)"},
			"proxy_mode":        map[string]any{"type": "string", "enum": []string{"inherit", "direct", "pool", "proxy"}, "description": "Optional: the proxy mode applied to the linked tasks when the schedule triggers"},
			"proxy_pool_id":     strParam("Optional (when proxy_mode=proxy): proxy pool node ID or name"),
			"proxy_url":         strParam("Optional (when proxy_mode=proxy and no proxy_pool_id is given): custom proxy URL"),
		}, "name", "schedule_type", "start_time"),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			if s.m.pg == nil {
				return actool.Errorf("The database is not initialized"), nil
			}
			var a struct {
				Name             string            `json:"name"`
				Enabled          *bool             `json:"enabled"`
				TimezoneMode     string            `json:"timezone_mode"`
				ScheduleType     string            `json:"schedule_type"`
				RunDate          string            `json:"run_date"`
				EndDate          string            `json:"end_date"`
				Weekdays         []int             `json:"weekdays"`
				StartTime        string            `json:"start_time"`
				EndTime          string            `json:"end_time"`
				StartImmediately bool              `json:"start_immediately"`
				TaskIDs          []json.RawMessage `json:"task_ids"`
				ProxyMode        string            `json:"proxy_mode"`
				ProxyPoolID      string            `json:"proxy_pool_id"`
				ProxyURL         string            `json:"proxy_url"`
			}
			if err := json.Unmarshal(in, &a); err != nil {
				return actool.Errorf("Invalid arguments: " + err.Error()), nil
			}
			taskIDs, err := parseInt64SliceFlexible(a.TaskIDs)
			if err != nil {
				return actool.Errorf(err.Error()), nil
			}
			enabled := true
			if a.Enabled != nil {
				enabled = *a.Enabled
			}
			req := scheduleRequest{
				Name:             a.Name,
				Enabled:          &enabled,
				TimezoneMode:     a.TimezoneMode,
				ScheduleType:     a.ScheduleType,
				RunDate:          a.RunDate,
				EndDate:          a.EndDate,
				Weekdays:         a.Weekdays,
				StartTime:        a.StartTime,
				EndTime:          a.EndTime,
				StartImmediately: a.StartImmediately,
				ProxyMode:        a.ProxyMode,
				ProxyPoolID:      a.ProxyPoolID,
				ProxyURL:         a.ProxyURL,
				TaskIDs:          taskIDs,
			}
			input := s.scheduleInput(req, nil)
			if err := s.validateScheduleProxy(&input, nil); err != nil {
				return actool.Errorf("Invalid proxy configuration: " + err.Error()), nil
			}
			item, err := s.m.pg.CreateTaskSchedule(input)
			if err != nil {
				return actool.Errorf("Failed to create the scheduled task: " + err.Error()), nil
			}
			s.applyScheduleProxyToTasks(item)
			if req.StartImmediately && item.Enabled {
				s.runScheduleTasks(item)
			}
			return jsonResult(s.scheduleDTO(item))
		})
}

func (s *Server) toolUpdateTaskSchedule() actool.CoreTool {
	return wrTool("update_task_schedule",
		"Modify an existing scheduled calendar task (only pass the fields you want to change; the others keep their current value). You can change the time window, the weekdays, the linked tasks, the enabled state or the proxy/proxy pool configuration.",
		objSchema(map[string]any{
			"schedule_id":       strParam("ID of the scheduled task to modify (required)"),
			"name":              strParam("Optional: new name"),
			"enabled":           map[string]any{"type": "boolean", "description": "Optional: enable or pause this schedule"},
			"schedule_type":     map[string]any{"type": "string", "enum": []string{"once", "weekly"}, "description": "Optional: rule type"},
			"timezone_mode":     map[string]any{"type": "string", "enum": []string{"beijing", "system"}, "description": "Optional: timezone mode"},
			"run_date":          strParam("Optional: start date YYYY-MM-DD"),
			"end_date":          strParam("Optional: end date YYYY-MM-DD (pass an empty string to clear it)"),
			"weekdays":          map[string]any{"type": "array", "items": map[string]any{"type": "integer"}, "description": "Optional: weekday list 1-7"},
			"start_time":        strParam("Optional: start time HH:MM"),
			"end_time":          strParam("Optional: end time HH:MM (pass an empty string to keep running)"),
			"start_immediately": map[string]any{"type": "boolean", "description": "Optional: whether to run immediately"},
			"task_ids":          map[string]any{"type": "array", "items": map[string]any{"type": "string"}, "description": "Optional: replace the list of linked task IDs"},
			"proxy_mode":        map[string]any{"type": "string", "enum": []string{"inherit", "direct", "pool", "proxy"}, "description": "Optional: proxy mode"},
			"proxy_pool_id":     strParam("Optional: proxy pool node ID or name"),
			"proxy_url":         strParam("Optional: custom proxy URL"),
		}, "schedule_id"),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			if s.m.pg == nil {
				return actool.Errorf("The database is not initialized"), nil
			}
			var a struct {
				ScheduleID       json.RawMessage   `json:"schedule_id"`
				Name             *string           `json:"name"`
				Enabled          *bool             `json:"enabled"`
				TimezoneMode     *string           `json:"timezone_mode"`
				ScheduleType     *string           `json:"schedule_type"`
				RunDate          *string           `json:"run_date"`
				EndDate          *string           `json:"end_date"`
				Weekdays         *[]int            `json:"weekdays"`
				StartTime        *string           `json:"start_time"`
				EndTime          *string           `json:"end_time"`
				StartImmediately *bool             `json:"start_immediately"`
				TaskIDs          *[]json.RawMessage `json:"task_ids"`
				ProxyMode        *string           `json:"proxy_mode"`
				ProxyPoolID      *string           `json:"proxy_pool_id"`
				ProxyURL         *string           `json:"proxy_url"`
			}
			if err := json.Unmarshal(in, &a); err != nil {
				return actool.Errorf("Invalid arguments: " + err.Error()), nil
			}
			id, ok := parseInt64Flexible(a.ScheduleID)
			if !ok {
				return actool.Errorf("schedule_id is invalid"), nil
			}
			old, err := s.m.pg.GetTaskSchedule(id)
			if err != nil {
				return actool.Errorf(fmt.Sprintf("Scheduled task #%d does not exist", id)), nil
			}
			trimClock := func(v string) string {
				if len(v) >= 5 {
					return v[:5]
				}
				return v
			}
			req := scheduleRequest{
				Name:             old.Name,
				Enabled:          &old.Enabled,
				TimezoneMode:     old.TimezoneMode,
				ScheduleType:     old.ScheduleType,
				RunDate:          old.RunDate,
				EndDate:          old.EndDate,
				Weekdays:         old.Weekdays,
				StartTime:        trimClock(old.StartTime),
				EndTime:          trimClock(old.EndTime),
				StartImmediately: old.StartImmediately,
				ProxyMode:        old.ProxyMode,
				ProxyPoolID:      old.ProxyPoolID,
				ProxyURL:         old.ProxyURL,
				TaskIDs:          old.TaskIDs,
			}
			if a.Name != nil {
				req.Name = *a.Name
			}
			if a.Enabled != nil {
				req.Enabled = a.Enabled
			}
			if a.TimezoneMode != nil {
				req.TimezoneMode = *a.TimezoneMode
			}
			if a.ScheduleType != nil {
				req.ScheduleType = *a.ScheduleType
			}
			if a.RunDate != nil {
				req.RunDate = *a.RunDate
			}
			if a.EndDate != nil {
				req.EndDate = *a.EndDate
			}
			if a.Weekdays != nil {
				req.Weekdays = *a.Weekdays
			}
			if a.StartTime != nil {
				req.StartTime = *a.StartTime
			}
			if a.EndTime != nil {
				req.EndTime = *a.EndTime
			}
			if a.StartImmediately != nil {
				req.StartImmediately = *a.StartImmediately
			}
			if a.TaskIDs != nil {
				ids, perr := parseInt64SliceFlexible(*a.TaskIDs)
				if perr != nil {
					return actool.Errorf(perr.Error()), nil
				}
				req.TaskIDs = ids
			}
			if a.ProxyMode != nil {
				req.ProxyMode = *a.ProxyMode
			}
			if a.ProxyPoolID != nil {
				req.ProxyPoolID = *a.ProxyPoolID
			}
			if a.ProxyURL != nil {
				req.ProxyURL = *a.ProxyURL
			}

			input := s.scheduleInput(req, old)
			if err := s.validateScheduleProxy(&input, old); err != nil {
				return actool.Errorf("Invalid proxy configuration: " + err.Error()), nil
			}
			item, err := s.m.pg.UpdateTaskSchedule(id, input)
			if err != nil {
				return actool.Errorf("Failed to update the scheduled task: " + err.Error()), nil
			}
			s.applyScheduleProxyToTasks(item)
			return jsonResult(s.scheduleDTO(item))
		})
}

func (s *Server) toolDeleteTaskSchedule() actool.CoreTool {
	return wrTool("delete_task_schedule",
		"Delete the given scheduled calendar task (the linked tasks themselves are not deleted).",
		objSchema(map[string]any{
			"schedule_id": strParam("ID of the scheduled task to delete (required)"),
		}, "schedule_id"),
		func(_ context.Context, in json.RawMessage) (actool.Result, error) {
			if s.m.pg == nil {
				return actool.Errorf("The database is not initialized"), nil
			}
			var a struct {
				ScheduleID json.RawMessage `json:"schedule_id"`
			}
			if err := json.Unmarshal(in, &a); err != nil {
				return actool.Errorf("Invalid arguments: " + err.Error()), nil
			}
			id, ok := parseInt64Flexible(a.ScheduleID)
			if !ok {
				return actool.Errorf("schedule_id is invalid"), nil
			}
			if _, err := s.m.pg.GetTaskSchedule(id); err != nil {
				return actool.Errorf(fmt.Sprintf("Scheduled task #%d does not exist", id)), nil
			}
			if err := s.m.pg.DeleteTaskSchedule(id); err != nil {
				return actool.Errorf("Failed to delete the scheduled task: " + err.Error()), nil
			}
			return jsonResult(map[string]any{"deleted": true, "schedule_id": id})
		})
}

// seedScheduleToolBindings binds calendar schedule tools to chat agents ONCE
// on existing DBs so users can create/manage calendar schedules from chat.
func (s *Server) seedScheduleToolBindings() {
	const flag = "schedule_tool_bindings_v1"
	if v, _, _ := s.m.pg.GetSetting(flag); v == "true" {
		return
	}
	keys := []string{"list_task_schedules", "create_task_schedule", "update_task_schedule", "delete_task_schedule"}
	for _, agentKey := range []string{"auto", "mainagent", "pentest"} {
		if err := s.m.pg.AddAgentToToolBinding(agentKey, keys); err != nil {
			log.Printf("[%s] failed to bind the calendar schedule tools by default: %v", agentKey, err)
			return
		}
	}
	_ = s.m.pg.SetSetting(flag, "true")
}
