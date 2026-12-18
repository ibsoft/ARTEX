package notify

import (
	"context"
	"reflect"
	"sort"
	"strings"
	"testing"
)

// This file pins down the **capability boundary** of the generic webhook
// template.
//
// This is the only place in the whole package where "a string supplied by the
// user is evaluated as code", so it has to be made explicit what it can and
// cannot do, and the tests have to pin those properties down — otherwise
// somebody who casually adds a method to the template context or a readFile to
// the FuncMap silently widens the capability surface, while the diff looks
// like a harmless little function.

// TestTemplateContextHasNoMethods is the most important one.
//
// text/template calls exported methods ({{.Foo}} can both read a field and
// call a method). So as soon as the template context can reach **any** type
// with exported methods, those methods are exposed to the template author.
// The context of this feature is deliberately pure data (exported fields
// only, zero methods).
//
// If this fails: somebody added a method to webhookTemplateData /
// webhookItem. Before letting it through, think about whether the template
// could use that method to read something that should not be exposed.
func TestTemplateContextHasNoMethods(t *testing.T) {
	for _, v := range []any{webhookTemplateData{}, webhookItem{}} {
		typ := reflect.TypeOf(v)
		if n := typ.NumMethod(); n != 0 {
			var names []string
			for i := 0; i < n; i++ {
				names = append(names, typ.Method(i).Name)
			}
			t.Fatalf("%s exposes %d method(s) (%s): text/template can call them, "+
				"which opens the capabilities of those methods to the template author", typ.Name(), n, strings.Join(names, ", "))
		}
	}
}

// TestTemplateFuncsAreMinimal pins down the set of functions exposed to the
// templates.
//
// Every additional function in the FuncMap is an additional capability. There
// are currently only json / jsons, which serialize a value into a JSON
// fragment — they cannot read files, cannot send requests and cannot execute
// commands.
func TestTemplateFuncsAreMinimal(t *testing.T) {
	var got []string
	for name := range webhookTemplateFuncs {
		got = append(got, name)
	}
	sort.Strings(got)
	want := []string{"json", "jsons"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("the set of template functions changed: got %v, expected %v. Before adding a function, make sure it does not widen the capability surface "+
			"(it must not read or write files, send network requests or execute commands)", got, want)
	}
}

// TestTemplateCannotReachUnknownData covers the out-of-bounds access in a
// template: reaching for something that does not exist has to fail instead of
// echoing something, and the failure message must not carry internal data
// out.
func TestTemplateCannotReachUnknownData(t *testing.T) {
	_, err := renderWebhookBody(`{"x": {{.Environment}}, "y": {{.Env}}}`, singleMsg())
	if err == nil {
		t.Fatal("accessing a field that does not exist should raise an error")
	}
	// The error must not contain the real content of the template context (the
	// finding title / summary).
	for _, leak := range []string{"SQL injection", "parameter id"} {
		if strings.Contains(err.Error(), leak) {
			t.Errorf("the template error leaked the message content %q: %v", leak, err)
		}
	}
}

// TestTemplateRenderFailsPermanently: a broken template is a configuration
// error that a retry cannot heal. Judged as retryable, a bad template would
// make every delivery burn three rounds of backoff for nothing.
func TestTemplateRenderFailsPermanently(t *testing.T) {
	cfg := map[string]any{
		"url":           "https://example.com/hook",
		"body_template": `{{.Items.`,
	}
	if err := (webhookChannel{}).Validate(cfg); err == nil {
		t.Fatal("a template syntax error should be caught when it is saved")
	}
	// Even when the validation is bypassed and the delivery goes out directly, it
	// still has to be judged a permanent failure instead of being retried.
	_, err := (webhookChannel{}).Send(context.Background(), cfg, singleMsg())
	if err == nil || !IsPermanent(err) {
		t.Fatalf("a broken template should be judged a permanent failure, got %v", err)
	}
}

// TestTemplateCanOnlyProduceJSON covers the constraint that "the result of
// rendering the template must be valid JSON".
// It also rules out usages such as "generate plain text with the template to
// trigger a different protocol".
func TestTemplateCanOnlyProduceJSON(t *testing.T) {
	// A legal template passes.
	ok := map[string]any{"url": "https://example.com/hook", "body_template": `{"t":{{json .Title}}}`}
	if err := (webhookChannel{}).Validate(ok); err != nil {
		t.Fatalf("a legal template should pass the validation: %v", err)
	}
	// A non-JSON render result has to be rejected (instead of being sent as it is).
	bad := map[string]any{"url": "http://127.0.0.1:1/hook", "body_template": `not json {{.Count}}`}
	_, err := (webhookChannel{}).Send(context.Background(), bad, singleMsg())
	if err == nil || !IsPermanent(err) {
		t.Fatalf("a non-JSON render result should be judged a permanent failure, got %v", err)
	}
	if !strings.Contains(err.Error(), "valid JSON") {
		t.Errorf("the error message should say that it is a JSON problem, got %v", err)
	}
}
