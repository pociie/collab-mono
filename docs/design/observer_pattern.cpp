#include <iostream>
#include <vector>
#include <string>
#include <algorithm>

enum class AgentEvent {
    TaskStarted,
    TaskCompleted,
    TaskFailed,
    MessageReceived,
};

std::string eventName(AgentEvent event) {
    switch (event) {
        case AgentEvent::TaskStarted:     return "TaskStarted";
        case AgentEvent::TaskCompleted:   return "TaskCompleted";
        case AgentEvent::TaskFailed:      return "TaskFailed";
        case AgentEvent::MessageReceived: return "MessageReceived";
    }
    return "Unknown";
}

class AgentObserver {
public:
    virtual ~AgentObserver() = default;
    virtual void onEvent(AgentEvent event, const std::string& payload) = 0;
};

class AgentRuntime {
public:
    void subscribe(AgentObserver* observer) {
        observers_.push_back(observer);
    }

    void unsubscribe(AgentObserver* observer) {
        observers_.erase(
            std::remove(observers_.begin(), observers_.end(), observer),
            observers_.end()
        );
    }

    void dispatch(AgentEvent event, const std::string& payload = "") {
        std::cout << "[Runtime] dispatch: " << eventName(event)
                  << (payload.empty() ? "" : " | " + payload) << "\n";
        for (auto* obs : observers_) {
            obs->onEvent(event, payload);
        }
    }

private:
    std::vector<AgentObserver*> observers_;
};

class LoggerObserver : public AgentObserver {
public:
    void onEvent(AgentEvent event, const std::string& payload) override {
        std::cout << "[Logger]  " << eventName(event)
                  << (payload.empty() ? "" : ": " + payload) << "\n";
    }
};

class OrchestratorObserver : public AgentObserver {
public:
    void onEvent(AgentEvent event, const std::string& payload) override {
        if (event == AgentEvent::TaskCompleted) {
            std::cout << "[Orchestrator] 다음 태스크 스케줄링 <- " << payload << "\n";
        } else if (event == AgentEvent::TaskFailed) {
            std::cout << "[Orchestrator] 재시도 or 폴백 처리 <- " << payload << "\n";
        }
    }
};

int main() {
    AgentRuntime runtime;
    LoggerObserver logger;
    OrchestratorObserver orchestrator;

    runtime.subscribe(&logger);
    runtime.subscribe(&orchestrator);

    runtime.dispatch(AgentEvent::TaskStarted,     "task-001");
    runtime.dispatch(AgentEvent::MessageReceived, "user query received");
    runtime.dispatch(AgentEvent::TaskCompleted,   "task-001");
    runtime.dispatch(AgentEvent::TaskFailed,      "task-002: timeout");

    std::cout << "\n-- Logger 구독 해제 후 --\n";
    runtime.unsubscribe(&logger);
    runtime.dispatch(AgentEvent::TaskCompleted, "task-003");

    return 0;
}
