#include "RobotomyRequestForm.hpp"

RobotomyRequestForm::RobotomyRequestForm(const std::string& target) : 
    AForm("Robotomy Request", 72, 45), _target(target) {
    std::srand(std::time(0));
}

void RobotomyRequestForm::execute(const Bureaucrat& executor) const {
    if (!isSigned()) throw AForm::FormNotSignedException();
    if (executor.getGrade() > getExecGrade()) throw AForm::GradeTooLowException();
    
    std::cout << "* drilling noises *\n";
    if (std::rand() % 2) {
        std::cout << _target << " has been robotomized successfully!\n";
    } else {
        std::cout << "Robotomy failed for " << _target << "!\n";
    }
}