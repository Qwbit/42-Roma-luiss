#include "AForm.hpp"

AForm::AForm(const std::string& name, int signGrade, int execGrade) : 
    _name(name), _isSigned(false), _signGrade(signGrade), _execGrade(execGrade) {
    if (signGrade < 1 || execGrade < 1) throw GradeTooHighException();
    if (signGrade > 150 || execGrade > 150) throw GradeTooLowException();
}

AForm::AForm(const AForm& src) : 
    _name(src._name), _isSigned(src._isSigned), 
    _signGrade(src._signGrade), _execGrade(src._execGrade) {}

AForm::~AForm() {}

AForm& AForm::operator=(const AForm& rhs) {
    if (this != &rhs)
        _isSigned = rhs._isSigned;
    return *this;
}

const std::string& AForm::getName() const { return _name; }
bool AForm::isSigned() const { return _isSigned; }
int AForm::getSignGrade() const { return _signGrade; }
int AForm::getExecGrade() const { return _execGrade; }

void AForm::beSigned(const Bureaucrat& bureaucrat) {
    if (bureaucrat.getGrade() > _signGrade)
        throw GradeTooLowException();
    _isSigned = true;
}

const char* AForm::GradeTooHighException::what() const throw() {
    return "Form grade too high (min = 1)";
}

const char* AForm::GradeTooLowException::what() const throw() {
    return "Form grade too low (max = 150)";
}

const char* AForm::FormNotSignedException::what() const throw() {
    return "Form is not signed";
}

std::ostream& operator<<(std::ostream& os, const AForm& form) {
    os << "Form " << form.getName()
       << " [Sign: " << form.getSignGrade()
       << ", Exec: " << form.getExecGrade()
       << ", Status: " << (form.isSigned() ? "SIGNED" : "UNSIGNED") << "]";
    return os;
}