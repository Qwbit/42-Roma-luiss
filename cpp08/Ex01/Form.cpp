#include "Form.hpp"
#include "Bureaucrat.hpp"

Form::Form(const std::string& name, int signGrade, int executeGrade) :
    _name(name), _isSigned(false), _signGrade(signGrade), _executeGrade(executeGrade) {
    if (signGrade < 1 || executeGrade < 1) throw GradeTooHighException();
    if (signGrade > 150 || executeGrade > 150) throw GradeTooLowException();
}

Form::Form(const Form& src) :
    _name(src._name), _isSigned(src._isSigned),
    _signGrade(src._signGrade), _executeGrade(src._executeGrade) {}

Form::~Form() {}

Form& Form::operator=(const Form& rhs) {
    if (this != &rhs)
        _isSigned = rhs._isSigned;
    return *this;
}

const std::string& Form::getName() const { return _name; }
bool Form::isSigned() const { return _isSigned; }
int Form::getSignGrade() const { return _signGrade; }
int Form::getExecuteGrade() const { return _executeGrade; }

void Form::beSigned(const Bureaucrat& bureaucrat) {
    if (bureaucrat.getGrade() > _signGrade)
        throw GradeTooLowException();
    _isSigned = true;
}

const char* Form::GradeTooHighException::what() const throw() {
    return "Form grade too high (min = 1)";
}

const char* Form::GradeTooLowException::what() const throw() {
    return "Form grade too low (max = 150)";
}

std::ostream& operator<<(std::ostream& os, const Form& form) {
    os << "Form " << form.getName()
       << " [Sign grade: " << form.getSignGrade()
       << ", Execute grade: " << form.getExecuteGrade()
       << ", Status: " << (form.isSigned() ? "SIGNED" : "UNSIGNED") << "]";
    return os;
}